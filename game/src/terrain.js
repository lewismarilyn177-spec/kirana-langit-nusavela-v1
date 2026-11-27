// Procedural archipelago terrain: heightfield islands, blended beach/grass/rock colouring, trees and boulders.
import * as THREE from 'three';
import { COLORS, WORLD } from './config.js';

/** Cheap 2D value noise: integer-lattice hash smoothed by cosine steps. */
function lattice(ix, iz, seed) {
  const n = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function smoothNoise(x, z, seed) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const a = lattice(ix, iz, seed);
  const b = lattice(ix + 1, iz, seed);
  const c = lattice(ix, iz + 1, seed);
  const d = lattice(ix + 1, iz + 1, seed);
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  return a * (1 - ux) * (1 - uz) + b * ux * (1 - uz) + c * (1 - ux) * uz + d * ux * uz;
}

export function terrainHeight(x, z) {
  const s = 0.0011;
  let h = 0;
  h += smoothNoise(x * s * 3, z * s * 3, 11) * 190;
  h += smoothNoise(x * s * 9, z * s * 9, 23) * 46;
  h += smoothNoise(x * s * 24, z * s * 24, 47) * 12;
  // Carve the lagoon chain: an amplitude falloff away from three island centres.
  const centres = [[-1700, -1100], [500, -900], [1800, 1300]];
  let weight = 0;
  for (const [cx, cz] of centres) {
    const d = Math.hypot(x - cx, z - cz);
    weight = Math.max(weight, Math.max(0, 1 - d / 1750));
  }
  h *= weight;
  const volcanoD = Math.hypot(x - (-1700), z - (-1100));
  if (volcanoD < 520) h += Math.max(0, (1 - volcanoD / 520) * 560 - 40);
  return h - 42;
}

function mixColors(a, b, t, out) {
  out.r = a.r + (b.r - a.r) * t;
  out.g = a.g + (b.g - a.g) * t;
  out.b = a.b + (b.b - a.b) * t;
}

export function buildTerrain(scene) {
  const seg = 148;
  const size = WORLD.size;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const seaBed = new THREE.Color(COLORS.seaDeep);
  const reef = new THREE.Color(0x2a9aa8);
  const sand = new THREE.Color(0xf2dfae);
  const grassA = new THREE.Color(COLORS.land);
  const grassB = new THREE.Color(COLORS.landDry);
  const rock = new THREE.Color(COLORS.landHigh);
  const stone = new THREE.Color(COLORS.rock);
  const lava = new THREE.Color(COLORS.volcano);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, Math.max(h, -14));
    const patch = smoothNoise(x * 0.004, z * 0.004, 91);
    const grain = smoothNoise(x * 0.03, z * 0.03, 57) * 0.12 - 0.06;
    if (h < -10) {
      mixColors(seaBed, reef, smoothstep(-10, -2, h), c);
    } else if (h < 2) {
      mixColors(sand, reef, smoothstep(2, -4, h), c);
    } else if (h < 90) {
      mixColors(grassA, grassB, patch, c);
      mixColors(c, sand, smoothstep(70, 10, h) * 0.35, c);
    } else if (h < 320) {
      mixColors(grassA, rock, smoothstep(90, 200, h), c);
      mixColors(c, stone, smoothstep(200, 320, h), c);
    } else {
      mixColors(stone, lava, smoothstep(320, 470, h), c);
    }
    colors[i * 3] = Math.min(1, Math.max(0, c.r + grain));
    colors[i * 3 + 1] = Math.min(1, Math.max(0, c.g + grain));
    colors[i * 3 + 2] = Math.min(1, Math.max(0, c.b + grain));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(mesh);
  scatterVegetation(scene);
  return mesh;
}

/** Deterministic palm clusters and boulders on the island slopes — dressing only, physics ignores them. */
function scatterVegetation(scene) {
  const treeSpots = [];
  const rockSpots = [];
  let seed = 7;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 2600 && treeSpots.length < 340; i += 1) {
    const x = (rand() * 2 - 1) * 4200;
    const z = (rand() * 2 - 1) * 4200;
    const h = terrainHeight(x, z);
    if (h > 6 && h < 110 && smoothNoise(x * 0.004, z * 0.004, 91) > 0.35) treeSpots.push([x, h, z, rand()]);
    if (h > 140 && h < 380 && rockSpots.length < 120) rockSpots.push([x, h, z, rand()]);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.7, 1.3, 9, 5);
  const crownGeo = new THREE.ConeGeometry(4.4, 7.5, 6);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8a5a34 });
  const crownMat = new THREE.MeshLambertMaterial({ color: 0x3f7a35 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeSpots.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const p = new THREE.Vector3();
  treeSpots.forEach(([x, h, z, r], idx) => {
    const scale = 0.7 + r * 0.9;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r * Math.PI * 2);
    sc.set(scale, scale, scale);
    p.set(x, h + 4.5 * scale, z);
    m.compose(p, q, sc);
    trunks.setMatrixAt(idx, m);
    p.set(x, h + 11 * scale, z);
    m.compose(p, q, sc);
    crowns.setMatrixAt(idx, m);
  });
  scene.add(trunks);
  scene.add(crowns);
  if (rockSpots.length) {
    const rockGeo = new THREE.DodecahedronGeometry(6, 0);
    const rockMat = new THREE.MeshLambertMaterial({ color: COLORS.rock });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockSpots.length);
    rockSpots.forEach(([x, h, z, r], idx) => {
      const scale = 0.5 + r * 1.8;
      q.setFromEuler(new THREE.Euler(r * 3, r * 5, r * 2));
      sc.set(scale, scale * 0.7, scale);
      p.set(x, h + 2 * scale, z);
      m.compose(p, q, sc);
      rocks.setMatrixAt(idx, m);
    });
    scene.add(rocks);
  }
}

function smoothstep(lo, hi, v) {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

/** True when a point sits over solid ground (used for crash / landing checks). */
export function overLand(x, z) { return terrainHeight(x, z) > 0.5; }

/** Flatten a landing corridor: the runway strip and its approach stay at deck height. */
export function deckHeight(x, z) { return Math.max(terrainHeight(x, z), 0); }
