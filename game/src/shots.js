// Screenshot autopilots: each ?shot=<name> scene flies the real flight model to a staged frame.
import * as THREE from 'three';

const SCENES = {
  // Cover faces straight into the low sun over the volcano chain, with a gentle patrol bank.
  cover: { throttle: 0.72, settle: 6.2, pos: [1400, 170, -500], heading: Math.PI * 0.62, camera: 'chase', roll: 0.16 },
  ringrun: { throttle: 0.78, settle: 5.0, pos: [-640, 175, 320], heading: Math.PI * 1.35, camera: 'chase' },
  cockpit: { throttle: 0.7, settle: 4.6, pos: [-560, 165, 420], heading: Math.PI * 1.3, camera: 'cockpit' },
  landing: { throttle: 0.45, settle: 7.4, pos: [40, 66, 1500], heading: Math.PI, camera: 'chase' },
};

export class Autopilot {
  constructor(name, flight, mission, camRef, plane) {
    const scene = SCENES[name] || SCENES.cover;
    this.flight = flight;
    this.camRef = camRef;
    this.plane = plane;
    this.throttle = scene.throttle;
    this.settle = scene.settle;
    this.camera = scene.camera;
    this.roll = scene.roll;
    this.ringTarget = name === 'ringrun' ? mission.rings[0].position : null;
    flight.pos.set(scene.pos[0], scene.pos[1], scene.pos[2]);
    flight.heading = scene.heading;
    flight.speed = 46;
    flight.throttle = this.throttle;
    camRef.mode = this.camera;
    mission.timeLeft = Math.max(mission.timeLeft, 120);
  }

  /** Steer the staged scene: descend toward the deck for landing shots, fly level otherwise. */
  steer(clock, flight) {
    const pitch = clamp((flight.pos.y - this.cruiseY()) * 0.045, -0.4, 0.4);
    flight.pitch = pitch * 0.35;
    flight.roll = this.roll !== undefined ? this.roll : 0;
    if (this.settle > 0) this.settle -= 1 / 60;
    flight.throttle = this.throttle;
  }

  cruiseY() {
    if (this.camera === 'chase' && this.settle < 3 && this.throttle < 0.5) return 18;
    return this.flight.pos.y > 100 ? 140 : 60;
  }
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
