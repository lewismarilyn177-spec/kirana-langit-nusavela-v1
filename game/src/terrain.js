// Procedural archipelago terrain: heightfield islands with beaches, slopes and a plume-topped volcano.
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

export function buildTerrain(scene) {
  const seg = 148;
  const size = WORLD.size;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color(0xe7d9a8);
  const seaBed = new THREE.Color(COLORS.seaDeep);
  const grass = new THREE.Color(COLORS.land);
  const rock = new THREE.Color(COLORS.landHigh);
  const lava = new THREE.Color(COLORS.volcano);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, Math.max(h, -14));
    const c = h < -10 ? seaBed : h < 2 ? sand : h < 90 ? grass : h < 320 ? rock : lava;
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(mesh);
  return mesh;
}

/** True when a point sits over solid ground (used for crash / landing checks). */
export function overLand(x, z) { return terrainHeight(x, z) > 0.5; }

/** Flatten a landing corridor: the runway strip and its approach stay at deck height. */
export function deckHeight(x, z) { return Math.max(terrainHeight(x, z), 0); }
