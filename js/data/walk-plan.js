// Covered walkways between the buildings at first-floor level.
//
// Measured (map metres: x east, y north) in registered north-up and side views of the HKUST(GZ) 3D Gaussian Splatting
// tour (https://hkustgz-tour.dreamscrf.com/): lines and widths to about 0.3 m, levels to about 0.2 m. Used as a
// reference only: nothing from the capture is embedded. OpenStreetMap has none of them. The older list in
// cs2/js/model/bridges.js, taken from the height map alone, stays the source of the CS2 blockout.
// Seen from above, the first metres of four of them lie under the boxes that hang from the wings. There the lines are
// carried on to the wall behind the boxes, as a photograph from the garden on KPF's project page shows it (reference
// only); the doors at these ends are inferred.
//   line   centre line, w width
//   roof   under side and top of the white roof edge
//   beam   under side and top of the white edge of the deck
//   posts  distance of the slim posts
//   piers  pairs of columns under the deck
//   open   length at the far end whose roof is a frame of square openings; hang: the box and the round column below it
//   panels the roof consists of white panels instead of dark roofing
//   gap    [x, y, width]: opening in the guard where an escalator arrives
//   from   wing whose tall dark wall the line starts at; W1 has its own door there (campus/highbay.js)
export const WALKWAYS = [
  { key: 'ADMIN', w: 5, roof: [9.6, 10.65], beam: [4.6, 6.3], posts: 4, tone: '#7b7778', piers: [[-109.3, -61.7], [-110.7, -77.7]], gap: [-106.7, -97.2, 3.2],
    line: [[-105.19, -40.03], [-105.5, -41.08], [-105.9, -42.53], [-106.45, -44.76], [-106.9, -47], [-107.45, -50], [-108.22, -54], [-108.78, -58], [-109.35, -62], [-109.83, -66], [-110.28, -70], [-110.55, -74], [-110.75, -78], [-110.77, -81], [-110.6, -84.7], [-110.33, -88.7], [-110, -92], [-109.5, -95.5], [-109.1, -98.6]] },
  { key: 'LIB', w: 4.05, roof: [9.3, 10.25], beam: [4.6, 6.1], posts: 5.2, panels: true, open: 5.7, hang: true, from: 'E4', line: [[86.84, 47.98], [91.95, 74.6]] },
  { key: 'LIB', w: 4, roof: [9.3, 10.15], beam: [4.5, 6.15], posts: 5.7, panels: true, open: 5, hang: true, from: 'W4', line: [[-19.3, 110.75], [0.9, 128.5]] },
  { key: 'UAC', w: 5.1, roof: [9.6, 10.75], beam: [4.3, 6.3], posts: 5, tone: '#857f78', from: 'E1', line: [[-0.39, -103.19], [-15.4, -115.2]] },
  { key: 'ADMIN', w: 5.24, roof: [9.7, 10.95], beam: [4.6, 6.3], posts: 4.4, tone: '#7a7777', gap: [-47.8, -131.8, 3.2], line: [[-49.6, -135.4], [-35.4, -129.3]] },
];
