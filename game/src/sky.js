// Golden-hour sky: gradient dome with a sun disc, warm fog, cloud layers, glinting sea and far volcanoes.
import * as THREE from 'three';
import { COLORS, SUN_DIR, WORLD } from './config.js';

export function buildSky(scene) {
  scene.fog = new THREE.Fog(COLORS.skyHorizon, WORLD.fogNear, WORLD.fogFar);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(7200, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(COLORS.skyTop) },
        mid: { value: new THREE.Color(COLORS.skyMid) },
        low: { value: new THREE.Color(COLORS.skyHorizon) },
        glow: { value: new THREE.Color(COLORS.sunGlow) },
        sunDir: { value: SUN_DIR },
      },
      vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 glow; uniform vec3 sunDir;
        void main() {
          vec3 dir = normalize(vPos);
          float h = dir.y;
          vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.85, h)) : mix(low, mid, smoothstep(-0.14, 0.0, h));
          // Warm band concentrated around the sun azimuth just above the horizon.
          float sunDot = max(dot(dir, sunDir), 0.0);
          float horizonBoost = (1.0 - smoothstep(0.0, 0.5, abs(h))) * pow(sunDot, 3.0);
          c = mix(c, low * 1.08, horizonBoost * 0.4);
          c += glow * (pow(sunDot, 260.0) * 1.35 + pow(sunDot, 24.0) * 0.30 + pow(sunDot, 5.0) * 0.08);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  scene.add(dome);
  buildCloudLayers(scene);
  return dome;
}

export function buildLights(scene) {
  const sun = new THREE.DirectionalLight(0xffc48a, 2.3);
  sun.position.set(SUN_DIR[0] * 2600, SUN_DIR[1] * 2600, SUN_DIR[2] * 2600);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xf7c9a0, 0x33553f, 1.05));
  const fill = new THREE.DirectionalLight(0x8fb3ff, 0.35);
  fill.position.set(1500, 900, -1400);
  scene.add(fill);
  return sun;
}

export function buildSea(scene) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      shallow: { value: new THREE.Color(COLORS.seaShallow) },
      deep: { value: new THREE.Color(COLORS.seaDeep) },
      glint: { value: new THREE.Color(COLORS.seaGlint) },
      fogColor: { value: new THREE.Color(COLORS.skyHorizon) },
      fogNear: { value: WORLD.fogNear },
      fogFar: { value: WORLD.fogFar },
      clock: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; varying float vDepth;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec2 vUv; varying float vDepth;
      uniform vec3 shallow; uniform vec3 deep; uniform vec3 glint; uniform vec3 fogColor;
      uniform float fogNear; uniform float fogFar; uniform float clock;
      void main() {
        // Lagoon colouring: shallow reef water near the middle, deep open sea outward.
        float warp = sin(vUv.x * 340.0 + clock * 1.2) * sin(vUv.y * 300.0 - clock * 0.9);
        float depthMix = smoothstep(0.30, 0.72, length(vUv - 0.5) * 1.8) + warp * 0.06;
        vec3 c = mix(shallow, deep, clamp(depthMix, 0.0, 1.0));
        // Sun glitter: sparkle compressed into a band along the sun azimuth.
        vec2 sunAz = normalize(vec2(-0.85, 0.52));
        vec2 rel = vUv - 0.5;
        float band = exp(-pow(dot(rel, vec2(-sunAz.y, sunAz.x)) * 7.5, 2.0)) * step(0.0, dot(rel, sunAz));
        float sparkle = smoothstep(0.965, 1.0, sin(vUv.x * 820.0 + clock * 1.7) * sin(vUv.y * 790.0 - clock * 1.3));
        c += glint * band * (sparkle * 1.6 + 0.05);
        // Distant water melts into the warm fog.
        float f = smoothstep(fogNear, fogFar, vDepth);
        c = mix(c, fogColor, f);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.size * 3, WORLD.size * 3, 1, 1), material);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -2;
  scene.add(sea);
  return material;
}

/** Two cloud decks: soft cumulus puffs mid-air and a thin high haze layer. */
function buildCloudLayers(scene) {
  const group = new THREE.Group();
  const puffMat = new THREE.MeshLambertMaterial({ color: COLORS.cloud, transparent: true, opacity: 0.82, emissive: 0x8a5a3a, emissiveIntensity: 0.28 });
  for (let i = 0; i < 34; i += 1) {
    const cloud = new THREE.Group();
    const blobs = 3 + (i * 7) % 4;
    for (let b = 0; b < blobs; b += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), puffMat);
      const s = 26 + ((i * 13 + b * 29) % 40);
      puff.scale.set(s, s * 0.45, s * 0.8);
      puff.position.set(b * 34 - blobs * 16, (b % 2) * 9, ((b * i) % 3) * 14);
      cloud.add(puff);
    }
    const ang = (i * 2.399) % (Math.PI * 2);
    const rad = 700 + ((i * 613) % 3400);
    const y = 420 + ((i * 97) % 5) * 95;
    cloud.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    cloud.rotation.y = (i * 1.7) % Math.PI;
    group.add(cloud);
  }
  const haze = new THREE.Mesh(
    new THREE.RingGeometry(2600, 6600, 48),
    new THREE.MeshBasicMaterial({ color: COLORS.cloud, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }),
  );
  haze.rotation.x = -Math.PI / 2;
  haze.position.y = 980;
  group.add(haze);
  scene.add(group);
  return group;
}

export function buildFarIslands(scene) {
  const group = new THREE.Group();
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * Math.PI * 2;
    const radius = 4700 + (i % 3) * 380;
    const height = 320 + ((i * 137) % 5) * 120;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(340 + (i % 4) * 120, height, 7),
      new THREE.MeshLambertMaterial({ color: i % 3 === 0 ? COLORS.volcano : COLORS.landHigh }),
    );
    cone.position.set(Math.cos(angle) * radius, height / 2 - 6, Math.sin(angle) * radius);
    group.add(cone);
    if (i % 3 === 0) {
      const plume = new THREE.Mesh(
        new THREE.SphereGeometry(110, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xf4e3d3, transparent: true, opacity: 0.4 }),
      );
      plume.position.set(cone.position.x, height + 60, cone.position.z);
      group.add(plume);
    }
  }
  scene.add(group);
  return group;
}
