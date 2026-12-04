// STARLIGHT SURVEY — tuning, palette and world layout.
// All numbers here are the game's own design decisions.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3200;
export const WORLD_H = 2000;

export const PALETTE = {
  spaceTop: '#04081a',
  spaceBottom: '#0a1230',
  nebulaA: 'rgba(88, 60, 180, 0.20)',
  nebulaB: 'rgba(20, 140, 160, 0.16)',
  nebulaC: 'rgba(190, 70, 110, 0.12)',
  hudBg: 'rgba(4, 10, 26, 0.78)',
  hudLine: 'rgba(120, 180, 255, 0.35)',
  text: '#eaf2ff',
  textDim: '#9db4d8',
  fuel: '#ffb02e',
  fuelLow: '#ff5252',
  credits: '#ffd76a',
  samples: '#7fe3a8',
  accent: '#59d6ff',
  station: '#8fd0ff',
  logTitle: '#ffd76a',
};

export const SHIP = {
  radius: 15,
  thrustAccel: 300, // px per second squared
  drag: 0.22, // per second, exponential
  maxSpeed: 430,
  fuelMax: 100,
  fuelBurnThrust: 7, // per second while any thrust key is held
  scanCost: 2,
  scanRadius: 560,
  scanCooldown: 1.2, // seconds
  surveyRange: 120,
  surveyTime: 1.6, // seconds of holding E to survey a planet
  surveyCost: 5,
  refuelRange: 140,
  refuelRate: 45, // fuel per second while holding E docked
};

// The home base. Refuel happens here.
export const STATION = {
  name: 'Harbor Station',
  x: 700,
  y: 1000,
  radius: 46,
};

// Six worlds, ordered near to far. Farther worlds pay more:
// the map rewards going further. All names are invented fiction.
// Every world must sit inside the 3200x2000 world — the ship is
// clamped to it, so a world outside the map can never be surveyed.
export const PLANETS = [
  {
    name: 'Veyra',
    kind: 'Rocky highlands',
    angleDeg: -35,
    dist: 430,
    radius: 34,
    color: '#c98a4b',
    dark: '#7a4a22',
    samples: 6,
    credits: 120,
    discovery: 'Veyra — iron-rich highlands, water ice in the craters.',
  },
  {
    name: 'Talos Minor',
    kind: 'Dust moon',
    angleDeg: 25,
    dist: 720,
    radius: 26,
    color: '#b9c2cc',
    dark: '#6d7683',
    samples: 8,
    credits: 160,
    discovery: 'Talos Minor — glass dunes and a buried signal beacon.',
  },
  {
    name: 'Ilya-3',
    kind: 'Ocean world',
    angleDeg: -125,
    dist: 1000,
    radius: 40,
    color: '#3f8fd2',
    dark: '#1d4f86',
    samples: 12,
    credits: 240,
    discovery: 'Ilya-3 — warm seas under thin ice, microbial blooms.',
  },
  {
    name: 'Kethra Prime',
    kind: 'Ringed giant',
    angleDeg: 145,
    dist: 1330,
    radius: 62,
    color: '#d8a35e',
    dark: '#8a5c26',
    ring: true,
    samples: 18,
    credits: 380,
    discovery: 'Kethra Prime — ring shepherd moons, helium rain.',
  },
  {
    name: 'Nereid Deep',
    kind: 'Ice giant',
    angleDeg: 215,
    dist: 1550,
    radius: 48,
    color: '#5ec8d8',
    dark: '#2a7d92',
    samples: 22,
    credits: 460,
    discovery: 'Nereid Deep — methane geysers over a dark ocean.',
  },
  {
    name: "Ostara's Veil",
    kind: 'Rare garden world',
    angleDeg: 30,
    dist: 1750,
    radius: 44,
    color: '#7fd08a',
    dark: '#3c7a48',
    rare: true,
    samples: 30,
    credits: 700,
    discovery: "Ostara's Veil — RARE: violet forests, breathable air.",
  },
];

export const CENTER = { x: WORLD_W / 2, y: WORLD_H / 2 };
export const DEFAULT_SEED = 7;
export const MISSION_TARGET = PLANETS.length;
