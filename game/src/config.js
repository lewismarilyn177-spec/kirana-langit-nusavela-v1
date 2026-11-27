// Solaya Sky Wardens: shared constants for world size, flight feel and mission tuning.
export const WORLD = {
  size: 9000,
  half: 4500,
  fogNear: 900,
  fogFar: 6500,
  runwayZ: 900,
};

export const FLIGHT = {
  throttleStep: 45,
  maxThrust: 48,
  drag: 0.024,
  lift: 0.55,
  gravity: 12.5,
  pitchRate: 1.05,
  rollRate: 2.0,
  yawRate: 0.6,
  stallSpeed: 15,
  maxSpeed: 95,
};

export const PLANE = {
  spawn: { x: 0, y: 110, z: 1400 },
  spawnHeading: Math.PI,
  hullMax: 100,
  fuelMax: 100,
  fuelBurn: 1.05,
};

// Golden-hour palette: the whole chain is lit by a low warm sun just off the west point.
export const COLORS = {
  skyTop: 0x4a6fb5,
  skyMid: 0xf2995f,
  skyHorizon: 0xffd18a,
  sunGlow: 0xffe3b0,
  seaShallow: 0x2fc4c9,
  seaDeep: 0x123a5e,
  seaGlint: 0xffc873,
  land: 0x57893f,
  landDry: 0x7e9a3f,
  landHigh: 0xb98d55,
  rock: 0x8a5f43,
  volcano: 0x7e3a2c,
  cloud: 0xffe9d2,
  ring: 0xffd23f,
  beacon: 0x4dff9d,
};

/** Sun direction (normalised, world space) shared by sky shader, sea glint and lights. */
export const SUN_DIR = (() => {
  const v = [-1800, 1400, 1100];
  const len = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / len, v[1] / len, v[2] / len];
})();

/** Screenshot scenes reachable as ?shot=<name>; each one runs the real game forward. */
export const SHOT_NAMES = ['cover', 'ringrun', 'cockpit', 'landing'];
