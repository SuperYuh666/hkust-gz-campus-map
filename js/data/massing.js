// Roof heights measured from the HKUST(GZ) 3D Gaussian Splatting tour (https://hkustgz-tour.dreamscrf.com/), used as a
// reference only: nothing from the capture is embedded. Method: a top-down height map of the capture (about 0.5 m per
// pixel, 0.5 m height steps) is registered to the OSM footprints with a similarity fit. The capture and the footprints
// still disagree locally by 1-4 m (about 3 m around the residences and the faculty housing, in different directions), so
// each footprint is first moved by its own measured offset to sample the height map, then split by straight cuts into
// zones of similar roof height; each zone gets the median roof height of its pixels (metres above the surrounding
// ground). The cuts are given back in OSM coordinates. Expect height errors of about 1-2 m, more where the capture is
// blurred.
// A zone is the part of the OSM footprint on the kept side of every cut: [nx, ny, t] keeps the points where
// nx * x + ny * y >= t (map metres, x = east, y = north).
export const MASSING = {
  D1A: [{ h: 29, cuts: [[-0.8713, 0.4907, -242.26]] }, { h: 22, cuts: [[0.8713, -0.4907, 242.26]] }],
  D1B: [{ h: 45, cuts: [[0.4974, 0.8675, -152.17]] }, { h: 22, cuts: [[-0.4974, -0.8675, 152.17]] }],
  D2A: [{ h: 25 }],
  D2B: [{ h: 52, cuts: [[0.8756, -0.4831, 299.28]] }, { h: 45, cuts: [[-0.8756, 0.4831, -299.28]] }],
  D3: [{ h: 52, cuts: [[0.505, 0.8631, -146.68]] }, { h: 22, cuts: [[-0.505, -0.8631, 146.68]] }],
  D4A: [{ h: 46, cuts: [[-0.8656, 0.5007, -384.35]] }, { h: 29, cuts: [[0.8656, -0.5007, 384.35], [0.5007, 0.8656, -248.17]] }, { h: 22, cuts: [[0.8656, -0.5007, 384.35], [-0.5007, -0.8656, 248.17]] }],
  D4B: [{ h: 33 }],
  D5A: [{ h: 22 }],
  D5B: [{ h: 59 }],
  D5C: [{ h: 46, cuts: [[-0.305, -0.9524, 279.48]] }, { h: 33, cuts: [[0.305, 0.9524, -279.48]] }],
  D6A: [{ h: 36 }],
  D6B: [{ h: 43 }],
  D6C: [{ h: 63, cuts: [[0.7669, -0.6418, 661.83]] }, { h: 39, cuts: [[-0.7669, 0.6418, -661.83]] }],
  DX1: [{ h: 29 }],
  DX2: [{ h: 6 }],
  DX3: [{ h: 23 }],
  FAC1: [{ h: 31, cuts: [[-0.8619, 0.507, -98]] }, { h: 23, cuts: [[0.8619, -0.507, 98]] }],
  FAC2: [{ h: 21, cuts: [[-0.5039, -0.8638, -354.78]] }, { h: 17, cuts: [[0.5039, 0.8638, 354.78]] }],
  FAC3: [{ h: 24, cuts: [[-0.8421, 0.5393, -121.37]] }, { h: 16, cuts: [[0.8421, -0.5393, 121.37]] }],
  FAC4: [{ h: 30 }],
  FAC5: [{ h: 20 }],
  FAC6: [{ h: 31, cuts: [[0.8597, -0.5108, 231.21]] }, { h: 27, cuts: [[-0.8597, 0.5108, -231.21], [0.8597, -0.5108, 219.61]] }, { h: 24, cuts: [[-0.8597, 0.5108, -231.21], [-0.8597, 0.5108, -219.61]] }],
  FAC7: [{ h: 37 }],
  FACA1: [{ h: 8 }],
  FACA2: [{ h: 8 }],
  DATA: [{ h: 19 }],
  ENERGY: [{ h: 14 }],
  FIRE: [{ h: 19, cuts: [[0.093, -0.9957, 64.83], [-0.093, 0.9957, -87.23], [0.9957, 0.093, 490.5]] }, { h: 14, cuts: [[0.093, -0.9957, 64.83], [0.093, -0.9957, 87.23]] }, { h: 14, cuts: [[0.093, -0.9957, 64.83], [-0.093, 0.9957, -87.23], [-0.9957, -0.093, -490.5]] }, { h: 8, cuts: [[-0.093, 0.9957, -64.83]] }],
};
