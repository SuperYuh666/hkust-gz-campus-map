// Ground colours, shared by everything that draws lawns, roads and paving.
//
// Each one is the average colour measured in the capture for that kind of ground, multiplied by one factor for all of
// them so that the white walls agree. A sunlit level surface is displayed in about its own tint, so the tints below are
// the colours on screen; a layer's texture only varies them.
export const GROUND = {
  asphalt: '#6c6e71', street: '#838287', gutter: '#c9c7c0',
  court: '#b5b3b0', paving: '#a5a39c', walk: '#c1bfb8', setts: '#b7b8b6', settsDark: '#a6a7a6',
  // lawns: `turf` is the common green that measured lawns are pulled towards; `lush` is watered grass near buildings
  turf: '#5f7040', lawn: '#5a6b39', lush: '#6b7f48', roof: '#5a673b',
  // unmown grass, dry to green
  grass: ['#857f53', '#767e4d', '#667645', '#576c3b', '#4a6032'], grassFar: '#6b7649',
  meadow: ['#8a8455', '#73794a', '#616f3e', '#536438'], bank: '#5e733c',
  // bare earth: damp, tan, pale, dust, then rubble
  soil: ['#5f4238', '#7e5f51', '#977a6a', '#b2998d', '#948f8a', '#807a75'],
  // building sites: dug-up and damp, red-brown, tan, dust, then broken concrete
  rubble: ['#6b4e43', '#95705f', '#b08a78', '#c9ac9c', '#c2bab2', '#a8a29c'], plates: ['#b59a7e', '#bda68c', '#ab9076', '#c2ad96'],
  fields: ['#75824b', '#687a42', '#82855a', '#5d7240', '#7a8154', '#8b7a66', '#8a8660', '#667648'],
};
