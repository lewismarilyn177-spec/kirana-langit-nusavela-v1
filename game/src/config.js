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

export const COLORS = {
  skyTop: 0x14367f,
  skyMid: 0x63b7e8,
  skyHorizon: 0xffbd85,
  seaShallow: 0x37b3d9,
  seaDeep: 0x0d3d63,
  land: 0x4f9a45,
  landHigh: 0xc9b17e,
  volcano: 0x7e3a2c,
  ring: 0xffd23f,
  beacon: 0x4dff9d,
};

/** Screenshot scenes reachable as ?shot=<name>; each one runs the real game forward. */
export const SHOT_NAMES = ['cover', 'ringrun', 'cockpit', 'landing'];
