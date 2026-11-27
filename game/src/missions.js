// Mission chain: ring courses, beacon rescues and landing trials, with scoring and progression.
import * as THREE from 'three';

export const KIND_RING = 'ring';
export const KIND_BEACON = 'beacon';
export const KIND_LAND = 'land';

/** The patrol tour around the Solaya chain, one waypoint set per mission. */
export const MISSIONS = [
  { kind: KIND_RING, label: 'M1 · RING RUN — thread the harbor gates', rings: [0, 1, 2, 3], time: 150 },
  { kind: KIND_BEACON, label: 'M2 · DISTRESS CALL — fly low over the beacons', spots: [0, 1], time: 160 },
  { kind: KIND_LAND, label: 'M3 · LANDING TRIAL — touch down on Pier 12 runway', target: 'runway', time: 120 },
  { kind: KIND_RING, label: 'M4 · REEF SLALOM — rings over the southern reef', rings: [4, 5, 6, 7], time: 150 },
  { kind: KIND_BEACON, label: 'M5 · FULL SWEEP — check every beacon in the chain', spots: [2, 3, 4, 5], time: 200 },
  { kind: KIND_LAND, label: 'M6 · PAD LANDING — set down on Pad Alpha', target: 'pad0', time: 150 },
];

export class MissionBoard {
  constructor(rings, beacons, pads) {
    this.rings = rings;
    this.beacons = beacons;
    this.pads = pads;
    this.index = 0;
    this.score = 0;
    this.timeLeft = MISSIONS[0].time;
    this.done = [];
    this.finished = false;
    this.rings.forEach((r) => { r.material.color.set(0x6b7078); });
    this.armRings();
  }

  get current() { return MISSIONS[this.index]; }

  armRings() {
    for (const i of this.current.rings || []) {
      this.rings[i].material.color.set(0xffd23f);
      this.rings[i].scale.setScalar(1);
    }
  }

  /** Per-frame progress checks; returns { event: string, score: number } or null. */
  update(dt, flight, planePos) {
    if (this.finished) return null;
    this.timeLeft -= dt;
    let event = null;
    const mission = this.current;
    if (mission.kind === KIND_RING) {
      for (const i of mission.rings) {
        const ring = this.rings[i];
        if (this.done.includes(i)) continue;
        const d = planePos.distanceTo(ring.position);
        if (d < 42) {
          this.done.push(i);
          ring.material.color.set(0x2ecc71);
          this.score += 150;
          event = { event: 'ring', score: 150 };
          break;
        }
      }
      if (this.done.length >= mission.rings.length) this.complete();
    } else if (mission.kind === KIND_BEACON) {
      for (const i of mission.spots) {
        if (this.done.includes(i)) continue;
        const b = this.beacons[i];
        const near = Math.hypot(planePos.x - b.x, planePos.z - b.z) < 90 && planePos.y - b.h < 130;
        if (near) {
          this.done.push(i);
          this.score += 220;
          event = { event: 'rescue', score: 220 };
          break;
        }
      }
      if (this.done.length >= mission.spots.length) this.complete();
    } else {
      const target = mission.target === 'runway' ? new THREE.Vector3(0, 8, 450) : this.pads[0].pad.position.clone();
      const near = planePos.distanceTo(target) < 150;
      if (near && flight.onDeck && flight.speed < 12) {
        flight.landings += 1;
        this.score += 500;
        event = { event: 'land', score: 500 };
        this.complete();
      }
    }
    if (this.timeLeft <= 0 && !this.finished) {
      this.finished = true;
      event = event || { event: 'timeout', score: 0 };
    }
    return event;
  }

  complete() {
    this.score += 300 + Math.round(this.timeLeft * 4);
    if (this.index + 1 >= MISSIONS.length) this.finished = true;
    else {
      this.index += 1;
      this.done = [];
      this.timeLeft = this.current.time;
      this.armRings();
    }
  }

  label() {
    if (this.finished) return 'PATROL COMPLETE — the chain is safe';
    return `${this.current.label} · ${Math.max(0, Math.round(this.timeLeft))}s`;
  }
}
