// Elevated links between the academic buildings, measured from the HKUST(GZ) 3D Gaussian Splatting tour
// (https://hkustgz-tour.dreamscrf.com/), used as a reference only: nothing from the capture is embedded. OSM has no
// footways or bridges for them. Method: in the top-down height map of the capture (see massing.js), the raised
// structures outside the OSM outlines were isolated by height band (8.5-13.5 m for the second-floor links, 13.5-21 m for
// the bridges between wings) and cut into slices 2 m apart along their length; the slice centres give the centreline,
// the slice widths the width, and the median height of the pixels the top of the link (0.5 m steps). The lines are
// brought into the OSM frame with the hub's offset (about 3 m), simplified to straight runs (W1-ADMIN keeps its gentle
// curve), and their ends carried 1.5 m into the OSM outlines of the buildings they join. Where an outline sits a few
// metres from the captured building the modelled link is longer than the captured one: by up to about 10 m on the east
// side and about 13 m at W1.
// Photographs (ArchDaily / KPF) show the hub's links as two-storey covered walkways (open ground floor, an open walkway
// on the second floor, a landscaped roof that continues the hub's roof garden); the library's links are its
// second-floor east and west corridor entrances (student guide). Floor levels are estimates that follow the wings'
// storeys.
//   kind: 'arm' (hub walkway with a roof garden), 'walk' (covered walkway), 'glass' (enclosed glazed corridor)
//   w: width (m); top: measured top of the link (m); deck: floor level of the link (m, estimate);
//   line: centreline in map metres (x = east, y = north); key: the feature it belongs to (picking, info card)
export const BRIDGES = [
  { key: 'HUB', kind: 'arm', w: 7.2, top: 11.75, line: [[-85.9, -4.4], [-57.8, -16.4]] },          // west concourse (LW1)
  { key: 'HUB', kind: 'arm', w: 7.2, top: 11.75, line: [[-66.3, 37.0], [-43.5, 22.9]] },           // west concourse (LW2)
  { key: 'HUB', kind: 'arm', w: 7.0, top: 11.75, line: [[1.8, -47.5], [31.8, -74.0]] },            // east concourse (LE1)
  { key: 'HUB', kind: 'arm', w: 7.3, top: 11.75, line: [[16.2, -11.2], [57.8, -35.9]] },           // east concourse (LE2)
  { key: 'HUB', kind: 'arm', w: 6.6, top: 11.75, line: [[42.2, 22.3], [80.3, 5.3]] },              // drum to the east concourse (LE3)
  { key: 'ADMIN', kind: 'walk', w: 5.5, top: 11.25, deck: 4.8,
    line: [[-106.7, -33.6], [-109.1, -64.9], [-110.2, -80.9], [-109.1, -100.6]] },                  // W1 to the administration building
  { key: 'LIB', kind: 'glass', w: 4.7, top: 10.75, deck: 4.8, line: [[88.1, 50.5], [89.8, 80.2]] },  // library 2F east entrance (E4)
  { key: 'LIB', kind: 'glass', w: 4.7, top: 10.75, deck: 4.8, line: [[-9.4, 111.2], [3.4, 124.1]] }, // library 2F west entrance (W4)
  { key: 'W2', kind: 'glass', w: 4.6, top: 16.25, deck: 9.6, line: [[-151.1, 7.8], [-142.8, 29.9]] },  // W1-W2
  { key: 'W3', kind: 'glass', w: 5.5, top: 17.25, deck: 9.6, line: [[-131.0, 54.4], [-113.0, 86.4]] }, // W2-W3
  { key: 'E2', kind: 'glass', w: 4.8, top: 16.75, deck: 9.6, line: [[66.2, -117.1], [81.4, -97.8]] },  // E1-E2
  { key: 'E3', kind: 'glass', w: 5.2, top: 17.25, deck: 9.6, line: [[97.2, -75.7], [113.6, -47.1]] },  // E2-E3
];
