// Solaya Sky Wardens: game boot, render loop, cameras and the title / end screens.
import * as THREE from 'three';
import { COLORS, PLANE, SHOT_NAMES } from './config.js';
import { Input } from './input.js';
import { buildSky, buildLights, buildSea, buildFarIslands } from './sky.js';
import { buildTerrain } from './terrain.js';
import { buildRunway, buildRings, buildBeacons, buildPads, animateWorld } from './world.js';
import { buildAircraft, buildDashboard, FlightState } from './aircraft.js';
import { Hud } from './hud.js';
import { AudioDeck } from './audio.js';
import { MissionBoard, MISSIONS } from './missions.js';
import { Autopilot } from './shots.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
buildSky(scene);
buildLights(scene);
buildTerrain(scene);
const seaShader = buildSea(scene);
buildFarIslands(scene);
buildRunway(scene);
const rings = buildRings(scene);
const beacons = buildBeacons(scene);
const pads = buildPads(scene);
const { plane, prop, shellParts } = buildAircraft(scene);

const hud = new Hud(document, canvas);
const input = new Input(canvas);
const audio = new AudioDeck();
const flight = new FlightState();
const mission = new MissionBoard(rings, beacons, pads);

const chaseCam = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 9000);
const cockpitCam = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.2, 9000);
scene.add(cockpitCam);
const dashboard = buildDashboard(cockpitCam);
let cameraMode = 'chase';
let screen = 'title';
let clock = 0;
let last = performance.now();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName && SHOT_NAMES.includes(shotName)) {
  screen = 'play';
  window.autopilot = new Autopilot(shotName, flight, mission, cameraRef(), plane);
} else {
  window.autopilot = null;
}

function cameraRef() { return { get mode() { return cameraMode; }, set mode(v) { cameraMode = v; } }; }

function placeAircraft() {
  plane.position.copy(flight.pos);
  plane.quaternion.copy(flight.orien);
  prop.rotation.z = flight.propSpin;
}

function updateCamera() {
  const cockpit = cameraMode === 'cockpit';
  plane.visible = !cockpit;
  dashboard.visible = cockpit;
  const back = new THREE.Vector3(0, 4.4, 15.5).applyQuaternion(flight.orien);
  if (cameraMode === 'chase') {
    chaseCam.position.copy(flight.pos).add(back);
    chaseCam.quaternion.copy(flight.orien);
    chaseCam.rotateX(-0.09);
  } else {
    cockpitCam.position.copy(flight.pos);
    cockpitCam.position.y += 1.15;
    cockpitCam.quaternion.copy(flight.orien);
  }
}

function startFlight() {
  screen = 'play';
  audio.unlock();
  hud.say('WARDENS OF SOLAYA — PATROL BEGINS', 2600);
}

function endScreen(reason) {
  screen = 'over';
  hud.say(reason, 0);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  seaShader.uniforms.clock.value = clock;

  if (input.pressed('KeyM')) hud.say(audio.toggleMute() ? 'MUTED' : 'SOUND ON', 1200);
  if (input.pressed('KeyC')) cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase';

  if (screen === 'title') {
    if (input.pressed('Space') || input.pressed('Enter')) startFlight();
    orbitTitle(chaseCam, dt);
    renderer.render(scene, chaseCam);
    return;
  }

  const steer = screen === 'play' && !window.autopilot ? input.steer() : { pitch: 0, roll: 0 };
  if (window.autopilot) window.autopilot.steer(clock, flight);
  const throttleAxis = window.autopilot ? 0 : input.throttleAxis();
  flight.step(dt, steer, throttleAxis, input.flaps(), input.brake());
  if (input.pressed('KeyR')) restartFlight();

  placeAircraft();
  animateWorld(rings, beacons, pads, clock);
  updateCamera();

  if (screen === 'play') {
    const event = mission.update(dt, flight, flight.pos);
    if (event) {
      if (event.event === 'ring') { audio.ringPass(); hud.say('GATE THREAD!', 1300); }
      if (event.event === 'rescue') { audio.rescue(); hud.say('SURVIVORS SPOTTED!', 1300); }
      if (event.event === 'land') { audio.touchdown(); hud.say('TOUCHDOWN!', 2000); }
      if (event.event === 'timeout') { endScreen('TIME OUT — patrol cut short'); }
      if (mission.finished && event.event !== 'timeout') endScreen('PATROL COMPLETE');
    }
    if (flight.crashed) { audio.crash(); endScreen('HULL LOST — press R to fly again'); }
  }

  audio.ambience(flight.speed, flight.throttle, flight.stalled);
  hud.update(flight, mission, mission.score, cameraMode);

  const cam = cameraMode === 'cockpit' ? cockpitCam : chaseCam;
  renderer.render(scene, cam);
  input.settle();
}

function orbitTitle(cam, dt) {
  const t = clock * 0.08;
  cam.position.set(Math.cos(t) * 90, 34, Math.sin(t) * 90 + 60);
  cam.lookAt(plane.position.x, plane.position.y + 6, plane.position.z);
}

function restartFlight() {
  flight.pos.set(PLANE.spawn.x, PLANE.spawn.y, PLANE.spawn.z);
  flight.heading = PLANE.spawnHeading;
  flight.pitch = 0; flight.roll = 0; flight.speed = 42;
  flight.fuel = PLANE.fuelMax; flight.hull = PLANE.hullMax;
  flight.crashed = false;
  mission.index = 0; mission.score = 0; mission.done = [];
  mission.timeLeft = MISSIONS[0].time;
  mission.finished = false;
  mission.armRings();
  screen = 'play';
  hud.say('PATROL RESUMED', 1600);
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  chaseCam.aspect = cockpitCam.aspect = window.innerWidth / window.innerHeight;
  chaseCam.updateProjectionMatrix();
  cockpitCam.updateProjectionMatrix();
});

window.__solaya = { flight, mission, camCtl: cameraRef(), startFlight, phase: () => screen };
requestAnimationFrame(frame);
