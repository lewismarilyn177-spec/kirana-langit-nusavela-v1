// The Solaya warden floatplane: model, arcade flight model, fuel and hull damage state.
import * as THREE from 'three';
import { FLIGHT, PLANE } from './config.js';
import { deckHeight } from './terrain.js';

export function buildAircraft(scene) {
  const plane = new THREE.Group();
  const bodyMat = new THREE.MeshPhongMaterial({ color: 0xd94f2b, shininess: 70 });
  const trimMat = new THREE.MeshPhongMaterial({ color: 0xf6efe2, shininess: 60 });
  const darkMat = new THREE.MeshPhongMaterial({ color: 0x30343c });
  const metalMat = new THREE.MeshPhongMaterial({ color: 0x9aa3ad, shininess: 90 });

  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(1.7, 8.2, 6, 12), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  plane.add(fuselage);
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.62, 1.5, 12), darkMat);
  cowl.rotation.x = Math.PI / 2;
  cowl.position.z = -6.6;
  plane.add(cowl);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 10), metalMat);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -7.9;
  plane.add(spinner);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.4, 12), trimMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = -6.2;
  plane.add(nose);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10), new THREE.MeshPhongMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.85, shininess: 120 }));
  canopy.scale.set(1, 0.85, 1.7);
  canopy.position.set(0, 1.15, -1.4);
  plane.add(canopy);
  const canopyFrame = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 14), trimMat);
  canopyFrame.position.set(0, 1.12, -0.2);
  plane.add(canopyFrame);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.32, 2.5), trimMat);
  wing.position.set(0, 0.9, -0.6);
  plane.add(wing);
  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.34, 0.5), bodyMat);
  wingStripe.position.set(0, 0.9, -1.5);
  plane.add(wingStripe);
  for (const side of [-1, 1]) {
    // Wing struts: a vertical post plus a diagonal brace down to the float.
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, 0.3), darkMat);
    strut.position.set(side * 3.6, 0.15, -0.4);
    plane.add(strut);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.22), metalMat);
    brace.position.set(side * 2.6, 0.1, 0.5);
    brace.rotation.x = 0.72;
    brace.rotation.z = side * -0.55;
    plane.add(brace);
    const float = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 6.2), bodyMat);
    float.position.set(side * 3.6, -1.5, 0.2);
    plane.add(float);
    const floatNose = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.6, 8), bodyMat);
    floatNose.rotation.x = -Math.PI / 2;
    floatNose.position.set(side * 3.6, -1.5, -3.4);
    plane.add(floatNose);
    const floatStep = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.12, 1.2), darkMat);
    floatStep.position.set(side * 3.6, -2.02, 1.6);
    plane.add(floatStep);
    const tipFloat = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 2.2, 4, 8), trimMat);
    tipFloat.rotation.x = Math.PI / 2;
    tipFloat.position.set(side * 6.9, -0.3, -0.4);
    plane.add(tipFloat);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.26, 1.5), trimMat);
  tail.position.set(0, 0.8, 5.4);
  plane.add(tail);
  const elevator = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.16, 0.8), trimMat);
  elevator.position.set(0, 0.8, 6.5);
  plane.add(elevator);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 1.7), bodyMat);
  fin.position.set(0, 2.0, 5.4);
  plane.add(fin);
  const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.9, 0.9), trimMat);
  rudder.position.set(0, 1.9, 6.7);
  plane.add(rudder);
  // Propeller: two blades that spin plus a translucent blur disc behind the spinner.
  const prop = new THREE.Group();
  const bladeMat = new THREE.MeshPhongMaterial({ color: 0x2a2e36, shininess: 40 });
  for (const angle of [0, Math.PI / 2]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 7.4, 0.09), bladeMat);
    blade.rotation.z = angle;
    prop.add(blade);
  }
  const blur = new THREE.Mesh(
    new THREE.CircleGeometry(3.9, 26),
    new THREE.MeshBasicMaterial({ color: 0x4b4038, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
  );
  prop.add(blur);
  prop.position.set(0, 0, -8.0);
  plane.add(prop);
  scene.add(plane);
  return { plane, prop, shellParts: [fuselage, canopy, nose, blur] };
}

/** A lit dashboard panel that rides in front of the cockpit camera. */
export function buildDashboard(camera) {
  const dash = new THREE.Group();
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.42, 0.14),
    new THREE.MeshPhongMaterial({ color: 0x1d2630 }),
  );
  panel.position.set(0, -0.5, -1.7);
  dash.add(panel);
  for (let i = 0; i < 3; i += 1) {
    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.085, 20),
      new THREE.MeshBasicMaterial({ color: [0x7dffe1, 0xffd23f, 0xff8a5c][i] }),
    );
    dial.position.set(-0.42 + i * 0.42, -0.47, -1.62);
    dial.rotation.x = -0.35;
    dash.add(dial);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.014, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x0a0f16 }),
    );
    rim.position.copy(dial.position);
    rim.rotation.copy(dial.rotation);
    dash.add(rim);
  }
  camera.add(dash);
  return dash;
}

export class FlightState {
  constructor() {
    this.pos = new THREE.Vector3(PLANE.spawn.x, PLANE.spawn.y, PLANE.spawn.z);
    this.heading = PLANE.spawnHeading;
    this.pitch = 0;
    this.roll = 0;
    this.speed = 42;
    this.throttle = 0.65;
    this.fuel = PLANE.fuelMax;
    this.hull = PLANE.hullMax;
    this.onDeck = false;
    this.propSpin = 0;
    this.orien = new THREE.Quaternion();
    this.forward = new THREE.Vector3();
    this.crashed = false;
    this.landings = 0;
  }

  /** One physics step: steering rates, lift, drag, gravity, ground contact. */
  step(dt, steer, throttleAxis, flaps, brake) {
    if (this.fuel > 0) {
      this.throttle = clamp(this.throttle + throttleAxis * FLIGHT.throttleStep * dt, 0.12, 1);
      this.fuel = Math.max(0, this.fuel - PLANE.fuelBurn * dt * (0.35 + this.throttle));
    }
    this.pitch = clamp(this.pitch + steer.pitch * FLIGHT.pitchRate * dt, -0.85, 0.85);
    this.roll = clamp(this.roll + steer.roll * FLIGHT.rollRate * dt, -1.25, 1.25);
    if (steer.roll === 0) this.roll *= 1 - 0.7 * dt;
    if (steer.pitch === 0) this.pitch *= 1 - 0.5 * dt;
    this.heading += (steer.roll === 0 ? 0 : 0) + Math.sin(this.roll) * FLIGHT.yawRate * dt * -1;

    this.euler = new THREE.Euler(this.pitch, this.heading, this.roll * -0.9, 'YXZ');
    this.orien.setFromEuler(this.euler);
    this.forward.set(0, 0, -1).applyQuaternion(this.orien);

    const thrust = this.fuel > 0 ? this.throttle * FLIGHT.maxThrust : 0;
    const along = this.forward.clone().multiplyScalar(thrust / Math.max(this.speed, 8));
    const liftY = FLIGHT.lift * this.speed * Math.cos(this.pitch) * (flaps ? 1.35 : 1);
    this.speed += (thrust - FLIGHT.drag * this.speed * this.speed * 0.9 - liftY * this.forward.y - (brake ? 8 : 0)) * dt;
    this.speed = Math.max(0, Math.min(FLIGHT.maxSpeed * (flaps ? 0.8 : 1), this.speed));

    this.pos.x += this.forward.x * this.speed * dt;
    this.pos.z += this.forward.z * this.speed * dt;
    this.pos.y += (this.forward.y * this.speed + liftY - FLIGHT.gravity) * dt * 0.55;

    const ground = deckHeight(this.pos.x, this.pos.z);
    this.onDeck = false;
    if (this.pos.y < ground + 3.2) {
      if (this.speed < 12 && Math.abs(this.pitch) < 0.25 && Math.abs(this.roll) < 0.3) {
        this.pos.y = ground + 3.2;
        this.pitch *= 0.8;
        this.roll *= 0.8;
        this.onDeck = true;
      } else {
        const severity = Math.min(30, this.speed + Math.abs(this.forward.y) * 22);
        this.hull -= severity * dt * 6;
        this.pos.y = ground + 3.2;
        if (this.speed > 6) this.speed *= 1 - 1.6 * dt;
      }
    }
    this.propSpin += (4 + this.throttle * 46) * dt;
    this.crashed = this.hull <= 0;
  }

  get altitude() { return this.pos.y; }
  get stalled() { return this.speed < FLIGHT.stallSpeed && !this.onDeck; }
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
