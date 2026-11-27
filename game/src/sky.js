// Sky dome, sun, fog, tropical sea and the far volcanic horizon of the Solaya chain.
import * as THREE from 'three';
import { COLORS, WORLD } from './config.js';

export function buildSky(scene) {
  scene.fog = new THREE.Fog(COLORS.skyHorizon, WORLD.fogNear, WORLD.fogFar);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(7200, 32, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(COLORS.skyTop) },
        mid: { value: new THREE.Color(COLORS.skyMid) },
        low: { value: new THREE.Color(COLORS.skyHorizon) },
      },
      vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 mid; uniform vec3 low;
        void main() {
          float h = normalize(vPos).y;
          vec3 c = h > 0.1 ? mix(mid, top, smoothstep(0.1, 0.8, h)) : mix(low, mid, smoothstep(-0.1, 0.1, h));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  scene.add(dome);
  return dome;
}

export function buildLights(scene) {
  const sun = new THREE.DirectionalLight(0xffe0b4, 2.1);
  sun.position.set(-1800, 2200, 1100);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xa8dcff, 0x2f5c33, 1.15));
  return sun;
}

export function buildSea(scene) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      shallow: { value: new THREE.Color(COLORS.seaShallow) },
      deep: { value: new THREE.Color(COLORS.seaDeep) },
      clock: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 shallow; uniform vec3 deep; uniform float clock;
      void main() {
        float warp = sin(vUv.x * 340.0 + clock * 1.2) * sin(vUv.y * 300.0 - clock * 0.9);
        float depthMix = smoothstep(0.32, 0.72, length(vUv - 0.5) * 1.8) + warp * 0.05;
        vec3 c = mix(shallow, deep, clamp(depthMix, 0.0, 1.0));
        float sparkle = smoothstep(0.986, 1.0, sin(vUv.x * 820.0 + clock * 1.7) * sin(vUv.y * 790.0));
        gl_FragColor = vec4(c + sparkle * 0.4, 1.0);
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.size * 3, WORLD.size * 3), material);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -2;
  scene.add(sea);
  return material;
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
        new THREE.MeshBasicMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.32 }),
      );
      plume.position.set(cone.position.x, height + 60, cone.position.z);
      group.add(plume);
    }
  }
  scene.add(group);
  return group;
}
