// SUNSET DRAG — every tuning number, colour and piece of copy in one place.
// Side-view 1/4-mile drag duel: YOU #31 (red) vs AZURA #22 (blue), Sunset Canyon.
// Written fresh for the drag-race entry (best-arcade-game-20261201-2000).

export const SEED = 7;

export const VIEW = { w: 1280, h: 720 };

// The strip: a quarter mile, start line at 0, finish at 402.336 m.
export const TRACK = {
  length: 402.336, // metres — a quarter mile
  eighth: 201.168, // the 1/8-mile marker
  pxPerM: 58, // world scale: a 4.6 m car draws ~267 px long
};

// Lane baselines in screen pixels (the two asphalt strips, side view).
// The near lane (player) sits lower and draws slightly bigger.
export const LANE_Y = { near: 532, far: 436 };

// Gears: [top speed in km/h at the 9000 rpm redline, full-throttle accel m/s^2].
// RPM inside a gear runs 1800 (at the gear's floor) to 9000 (at its ceiling).
export const GEARS = [
  { top: 68, accel: 15.0 },
  { top: 112, accel: 11.0 },
  { top: 162, accel: 8.5 },
  { top: 218, accel: 6.5 },
  { top: 295, accel: 7.0 },
];

export const ENGINE = {
  idleRpm: 900,
  floorRpm: 1800, // rpm at the bottom of a gear
  redline: 9000,
  limiter: 9100, // past this the engine cuts (no accel)
  perfectLo: 7600, // shift window: the shift light burns here
  perfectHi: 9000,
  goodLo: 5500,
  launchPerfectLo: 3500, // launch rpm sweet spot
  launchPerfectHi: 6500,
  launchRevRate: 7500, // rpm per second while holding gas on the line
  launchDecayRate: 9000, // rpm per second while off the gas on the line
  shiftTime: 0.15, // seconds of clutch (no drive) per shift
};

// NITRO — the named twist: SHIFT → NITRO. Perfect shifts charge the meter;
// SPACE burns it for a burst of speed.
export const NITRO = {
  max: 100,
  start: 50, // the meter starts half full
  minToUse: 20,
  topMult: 1.3,
  accelMult: 1.8,
  drain: 40, // per second while burning
  perfectShiftCharge: 12,
  goodShiftCharge: 5,
  perfectLaunchCharge: 15,
};

export const SCORE = {
  perfectLaunch: 500,
  perfectShift: 150,
  goodShift: 50,
  win: 2000,
  lose: 800,
  topSpeedBonus: 300, // top speed >= 260 km/h
  nitroBurnedBonus: 200, // any nitro burned during the race
  topSpeedTarget: 260,
};

export const RACE = {
  credits: 3,
  lightStep: 0.8, // seconds per red light on the tree
  lights: 3,
};

export const BEST_KEY = 'sunset-drag.best';

// The two drivers. The player runs the near (lower) lane, slightly bigger;
// the rival runs the far (upper) lane.
export const DRIVERS = [
  {
    name: 'YOU', color: '#e8232a', dark: '#8f0f16', light: '#ff7a6e',
    number: 31, lane: 'near', scale: 1.0, topMul: 1.0, player: true,
    body: 'coupe',
  },
  {
    name: 'AZURA', color: '#2f7fe0', dark: '#17457f', light: '#7db6ff',
    number: 22, lane: 'far', scale: 0.94, topMul: 1.01, player: false,
    body: 'mpv',
  },
];

// Sunset palette: sky, canyon, asphalt, HUD.
export const PALETTE = {
  skyTop: '#2a1245',
  skyMid: '#7a2d5e',
  skyLow: '#ff7e3d',
  sun: '#ffd166',
  sunGlow: 'rgba(255, 209, 102, 0.4)',
  mesaFar: '#5a2a4a',
  mesaNear: '#45203a',
  sand: '#c98f4e',
  sandDark: '#a96f38',
  sandLight: '#e0aa63',
  asphalt: '#33333b',
  asphaltDark: '#2a2a31',
  asphaltEdge: '#e8e4da',
  line: '#f2ede2',
  stand: '#6e5a7e',
  standDark: '#54455f',
  standRoof: '#c94f3d',
  billboard: '#f2ede2',
  fence: '#8a7a5a',
  hud: '#ffffff',
  hudDim: '#d8d2c4',
  hudGold: '#ffd166',
  hudRed: '#ff4d4d',
  hudGreen: '#7dff8a',
  nitro: '#ff9f1c',
  nitroHot: '#ff5e00',
  shift: '#ff2e2e',
  smoke: 'rgba(205, 205, 205, 0.55)',
  dust: 'rgba(214, 178, 120, 0.55)',
};

// Our own names — never the reference video's track, city or car brands.
export const BANNER = 'SUNSET CANYON — 1/4 MILE';
export const BILLBOARDS = ['SUNSET CANYON', 'SHIFT → NITRO', 'QUARTER MILE GP'];
export const COUNTS_LINE = '2 DRIVERS · 1/4 MILE · 5 GEARS';
