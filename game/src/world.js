// World dressing: the runway strip with edge lights, floating landing pads, target rings and beacons.
import * as THREE from 'three';
import { COLORS, WORLD } from './config.js';
import { deckHeight } from './terrain.js';

export function buildRunway(scene) {
  const group = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(60, 6, 900),
    new THREE.MeshLambertMaterial({ color: 0x3d3f46 }),
  );
  deck.position.set(0, 7, WORLD.runwayZ - 450);
  group.add(deck);
  for (let i = 0; i < 12; i += 1) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 34),
      new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }),
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 10.2, deck.position.z - 400 + i * 74);
    group.add(stripe);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i += 1) {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 8, 6),
        new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? 0xff5f3c : 0xffe45e }),
      );
      lamp.position.set(side * 33, 11, deck.position.z - 420 + i * 62);
      group.add(lamp);
    }
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(70, 4, 12),
      new THREE.MeshLambertMaterial({ color: 0x9c6b3f }),
    );
    pier.position.set(side * 55, 5, deck.position.z + 430);
    group.add(pier);
  }
  const beacon = new THREE.Mesh(
    new THREE.ConeGeometry(9, 30, 8),
    new THREE.MeshBasicMaterial({ color: 0x4dff9d }),
  );
  beacon.position.set(0, 30, deck.position.z + 460);
  group.add(beacon);
  scene.add(group);
  return group;
}

export function buildRings(scene) {
  const rings = [];
  const ringDefs = [
    [ -150, 140, 400 ], [ -380, 210, -50 ], [ -220, 260, -560 ], [ 160, 190, -1020 ],
    [ 540, 150, -760 ], [ 860, 120, -180 ], [ 700, 170, 520 ], [ 380, 140, 980 ],
  ];
  for (const [x, y, z] of ringDefs) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(42, 5, 10, 26),
      new THREE.MeshBasicMaterial({ color: COLORS.ring }),
    );
    ring.position.set(x, y, z);
    ring.rotation.y = Math.PI / 2;
    scene.add(ring);
    rings.push(ring);
  }
  return rings;
}

export function buildBeacons(scene) {
  const beacons = [];
  const spots = [[-1700, -1100], [500, -900], [1800, 1300], [-800, 400], [1200, -300], [2300, 700]];
  for (const [x, z] of spots) {
    const h = Math.max(deckHeight(x, z), 0);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 3, 26, 8),
      new THREE.MeshLambertMaterial({ color: 0x555f66 }),
    );
    post.position.set(x, h + 13, z);
    scene.add(post);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(7, 12, 10),
      new THREE.MeshBasicMaterial({ color: COLORS.beacon }),
    );
    glow.position.set(x, h + 30, z);
    scene.add(glow);
    beacons.push({ light: glow, x, z, h });
  }
  return beacons;
}

export function buildPads(scene) {
  const pads = [];
  const spots = [[300, 1500], [-1100, 300], [1900, -500]];
  for (const [x, z] of spots) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(120, 8, 120),
      new THREE.MeshLambertMaterial({ color: 0x2f4f57 }),
    );
    pad.position.set(x, 9, z);
    scene.add(pad);
    const mark = new THREE.Mesh(
      new THREE.TorusGeometry(40, 3, 8, 30),
      new THREE.MeshBasicMaterial({ color: 0xff8c42 }),
    );
    mark.rotation.x = Math.PI / 2;
    mark.position.set(x, 14, z);
    scene.add(mark);
    pads.push({ pad, mark, x, z });
  }
  return pads;
}

/** Ticking world dressing: ring spin, beacon pulse, pad bob. */
export function animateWorld(rings, beacons, pads, clock) {
  for (let i = 0; i < rings.length; i += 1) rings[i].rotation.z = clock * (0.6 + i * 0.05);
  for (let i = 0; i < beacons.length; i += 1) {
    const pulse = 0.75 + Math.sin(clock * 4 + i * 1.7) * 0.25;
    beacons[i].light.scale.setScalar(pulse);
  }
  for (let i = 0; i < pads.length; i += 1) {
    pads[i].pad.position.y = 9 + Math.sin(clock * 0.9 + i) * 0.8;
    pads[i].mark.position.y = pads[i].pad.position.y + 5;
  }
}
