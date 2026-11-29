import * as THREE from 'three';
import { createCloudSprite, createGlowSprite } from '../lib/materials.js';
import { mulberry32 } from '../lib/textures.js';

export function createSky(resources) {
  const geometry = new THREE.SphereGeometry(310, 48, 32);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPosition;
      uniform float uTime;

      void main() {
        vec3 dir = normalize(vWorldPosition - vec3(0.0, 8.0, 0.0));
        float h = dir.y;

        vec3 horizon = vec3(0.9, 0.56, 0.44);
        vec3 rose = vec3(0.55, 0.25, 0.44);
        vec3 zenith = vec3(0.12, 0.19, 0.46);
        vec3 nadir = vec3(0.25, 0.16, 0.36);

        vec3 color = mix(rose, horizon, smoothstep(-0.08, 0.25, h));
        color = mix(color, zenith, smoothstep(-0.035, 0.16, h));
        color = mix(color, nadir, smoothstep(-0.05, -0.65, h));

        vec3 sunDir = normalize(vec3(-0.64, 0.10, -0.76));
        float sunFacing = max(dot(dir, sunDir), 0.0);
        float sunCore = pow(sunFacing, 900.0);
        float sunBloom = pow(sunFacing, 18.0);
        float sunHaze = pow(sunFacing, 4.0);
        color += vec3(1.0, 0.74, 0.41) * sunCore * 1.35;
        color += vec3(1.0, 0.55, 0.33) * sunBloom * 0.24;
        color += vec3(0.85, 0.42, 0.48) * sunHaze * 0.07;

        float veil = sin(dir.x * 5.2 + dir.z * 2.8 + uTime * 0.008) * 0.5 + 0.5;
        veil *= smoothstep(0.02, 0.5, h) * smoothstep(0.9, 0.25, h);
        color += vec3(0.055, 0.025, 0.065) * veil * 0.16;

        float warmth = smoothstep(0.2, -0.25, h);
        color += vec3(0.035, 0.006, 0.009) * warmth;

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(geometry, material);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}

export function createMistField(resources) {
  const random = mulberry32(1776);
  const group = new THREE.Group();
  const horizons = new THREE.Group();
  const lowerClouds = new THREE.Group();

  for (let i = 0; i < 30; i += 1) {
    const cloud = createCloudSprite(
      resources.cloudTextures[i % resources.cloudTextures.length],
      i % 4 === 0 ? 0xd9e3f4 : i % 3 === 0 ? 0xf1d4dd : 0xf9e2da,
      0.07 + random() * 0.12,
    );
    const depth = -28 - random() * 76;
    const side = (random() - 0.5) * 120;
    const width = 24 + random() * 48;
    cloud.position.set(side, 4 + random() * 25, depth);
    cloud.scale.set(width, width * (0.22 + random() * 0.25), 1);
    cloud.material.rotation = (random() - 0.5) * 0.12;
    cloud.userData.drift = 0.06 + random() * 0.12;
    cloud.userData.phase = random() * Math.PI * 2;
    horizons.add(cloud);
  }

  for (let i = 0; i < 46; i += 1) {
    const angle = random() * Math.PI * 2;
    const distance = 8 + random() * 90;
    const cloud = createCloudSprite(
      resources.cloudTextures[(i + 1) % resources.cloudTextures.length],
      i % 5 === 0 ? 0xdde7f4 : i % 2 === 0 ? 0xf7dfe4 : 0xfbe8dd,
      0.16 + random() * 0.23,
    );
    const width = 28 + random() * 52;
    cloud.position.set(
      Math.cos(angle) * distance,
      -12 + random() * 9,
      Math.sin(angle) * distance - 18,
    );
    cloud.scale.set(width, width * (0.18 + random() * 0.22), 1);
    cloud.userData.drift = 0.03 + random() * 0.08;
    cloud.userData.phase = random() * Math.PI * 2;
    lowerClouds.add(cloud);
  }

  group.add(horizons, lowerClouds);
  return { group, horizons, lowerClouds };
}

export function updateMistField(mist, time) {
  mist.horizons.children.forEach((cloud, index) => {
    cloud.position.x += Math.sin(time * 0.025 * cloud.userData.drift + cloud.userData.phase) * 0.008;
    cloud.position.y += Math.cos(time * 0.02 + index) * 0.002;
  });
  mist.lowerClouds.children.forEach((cloud, index) => {
    cloud.position.x += Math.sin(time * 0.018 * cloud.userData.drift + cloud.userData.phase) * 0.01;
    cloud.position.y += Math.sin(time * 0.03 + index * 0.7) * 0.003;
  });
}

export function createPollen(resources) {
  const random = mulberry32(4481);
  const count = 460;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const radius = 5 + Math.sqrt(random()) * 43;
    const angle = random() * Math.PI * 2;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = -2 + random() * 31;
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.7 - 5;
    phases[i] = random() * Math.PI * 2;
    sizes[i] = 0.045 + random() * 0.11;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uMap: { value: resources.glowTexture },
      uColor: { value: new THREE.Color(0xffe9be) },
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vPhase;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.16 + aPhase) * 0.9;
        p.y += sin(uTime * 0.24 + aPhase * 1.7) * 0.5;
        p.z += cos(uTime * 0.13 + aPhase * 0.8) * 0.7;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * uPixelRatio * (230.0 / max(1.0, -mvPosition.z));
        vPhase = aPhase;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      varying float vPhase;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float twinkle = 0.54 + sin(vPhase * 3.1) * 0.14;
        gl_FragColor = vec4(uColor, tex.a * twinkle);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

export function createFallingPetals(resources) {
  const random = mulberry32(634);
  const count = 90;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (random() - 0.5) * 62;
    positions[i * 3 + 1] = random() * 28;
    positions[i * 3 + 2] = (random() - 0.5) * 52 - 5;
    phases[i] = random() * Math.PI * 2;
    speeds[i] = 0.1 + random() * 0.22;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uMap: { value: resources.glowTexture },
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vPhase;
      void main() {
        vec3 p = position;
        p.y = mod(position.y - uTime * aSpeed + 40.0, 34.0) - 3.0;
        p.x += sin(uTime * 0.22 + aPhase) * 1.3;
        p.z += cos(uTime * 0.17 + aPhase) * 0.8;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = 0.11 * uPixelRatio * (250.0 / max(1.0, -mvPosition.z));
        vPhase = aPhase;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vPhase;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        vec3 color = mix(vec3(1.0, 0.74, 0.78), vec3(1.0, 0.92, 0.76), sin(vPhase) * 0.5 + 0.5);
        gl_FragColor = vec4(color, tex.a * 0.52);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geometry, material);
}

export function createDistantIslets(resources) {
  const random = mulberry32(1329);
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: 0xa795ad,
    roughness: 0.93,
    flatShading: true,
  });
  const mossMaterial = new THREE.MeshStandardMaterial({
    color: 0xaabb9f,
    roughness: 0.9,
    flatShading: true,
  });
  for (let i = 0; i < 13; i += 1) {
    const angle = random() * Math.PI * 2;
    const distance = 48 + random() * 90;
    const islet = new THREE.Group();
    const radius = 0.9 + random() * 2.1;
    islet.position.set(
      Math.cos(angle) * distance,
      -1 + random() * 30,
      Math.sin(angle) * distance - 22,
    );
    const rock = new THREE.Mesh(new THREE.ConeGeometry(radius, radius * 2.2, 7), material);
    rock.rotation.x = Math.PI;
    rock.position.y = -radius * 0.8;
    islet.add(rock);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.92, radius * 0.24, 8), mossMaterial);
    cap.position.y = 0.13;
    islet.add(cap);
    const tree = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius * 0.55, 1),
      new THREE.MeshStandardMaterial({ color: i % 3 ? 0xc8b9d4 : 0xd8c4b5, roughness: 0.9, flatShading: true }),
    );
    tree.position.y = radius * 0.63;
    tree.scale.y = 0.7;
    islet.add(tree);
    const halo = createGlowSprite(resources.glowTexture, 0xffddbd, radius * 2.5, 0.07);
    halo.position.y = -radius * 0.8;
    islet.add(halo);
    for (let puffIndex = 0; puffIndex < 2; puffIndex += 1) {
      const cloud = createCloudSprite(
        resources.cloudTextures[(i + puffIndex) % resources.cloudTextures.length],
        0xf3dbe3,
        0.13 + random() * 0.08,
      );
      cloud.position.set((random() - 0.5) * radius, -radius * (0.65 + puffIndex * 0.35), (random() - 0.5) * radius);
      cloud.scale.set(radius * (3.2 + puffIndex * 0.7), radius * (0.9 + puffIndex * 0.18), 1);
      islet.add(cloud);
    }
    islet.userData.phase = random() * Math.PI * 2;
    islet.userData.baseY = islet.position.y;
    group.add(islet);
  }
  return group;
}
