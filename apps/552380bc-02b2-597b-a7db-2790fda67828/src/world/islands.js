import * as THREE from 'three';
import { createCloudSprite, makeVertexColoredRock, softMaterial } from '../lib/materials.js';
import { mulberry32 } from '../lib/textures.js';
import {
  createBlossom,
  createChimeGarden,
  createGardenTree,
  createIslandVines,
  createPavilion,
  createSeedPods,
  createStoneArch,
  scatterGarden,
} from './vegetation.js';

export const ISLAND_DEFS = [
  {
    name: 'Solace',
    position: [0, 3.3, 0],
    radius: 6.2,
    flower: [0.36, 0.2],
    tree: 'orb',
    treeOffset: [-0.25, -0.16],
    petals: 0xf6b6c8,
    heart: 0xffe6a6,
    canopies: [0xf4b7c5, 0xf8d1c0, 0xdfc7e8],
    moss: 0xa9c3a0,
    rockTop: 0xc6a9b7,
    rockBottom: 0x776d8d,
    mist: 0xf8dce4,
    routeName: 'the heart garden',
  },
  {
    name: 'Lull',
    position: [-20.5, 8.6, -7],
    radius: 4.9,
    flower: [0.3, 0.11],
    tree: 'spire',
    treeOffset: [-0.24, -0.3],
    petals: 0xd7c2ef,
    heart: 0xffedb8,
    canopies: [0xd9c7ee, 0xf4c9d6, 0xd2d8ef],
    moss: 0xadc4a5,
    rockTop: 0xc4aec9,
    rockBottom: 0x716c8e,
    mist: 0xeddff2,
    routeName: 'the sleeping meadow',
  },
  {
    name: 'Hush',
    position: [18.8, 6.7, -11.5],
    radius: 5.2,
    flower: [-0.33, 0.16],
    tree: 'willow',
    treeOffset: [0.13, -0.25],
    petals: 0xffd0bd,
    heart: 0xfff0ba,
    canopies: [0xbdd8c5, 0xd5e1bd, 0xaec9bc],
    moss: 0xa3bea0,
    rockTop: 0xc8b1b7,
    rockBottom: 0x77728f,
    mist: 0xf3d8da,
    routeName: 'the listening wood',
  },
  {
    name: 'Morrow',
    position: [14.5, 14.2, 10.5],
    radius: 4.4,
    flower: [0.22, 0.25],
    tree: 'orb',
    treeOffset: [-0.2, -0.2],
    petals: 0xf7d0dd,
    heart: 0xffe6a2,
    canopies: [0xf0b6bd, 0xffd3b0, 0xecd6bb],
    moss: 0xb3c6a4,
    rockTop: 0xcbb1bf,
    rockBottom: 0x766d8a,
    mist: 0xf6dfde,
    routeName: 'the morning terrace',
  },
  {
    name: 'Vesper',
    position: [-13.5, 15.2, 11],
    radius: 4.55,
    flower: [-0.24, 0.25],
    tree: 'willow',
    treeOffset: [0.19, -0.22],
    petals: 0xccd5f2,
    heart: 0xffefbf,
    canopies: [0xc9d7e9, 0xd8c8e8, 0xbfd9d1],
    moss: 0xa8c1a3,
    rockTop: 0xc5b1c9,
    rockBottom: 0x726d8c,
    mist: 0xe8dff1,
    routeName: 'the evening boughs',
  },
  {
    name: 'Aster',
    position: [1.5, 21.6, -24],
    radius: 4.05,
    flower: [0.02, 0.35],
    tree: 'spire',
    treeOffset: [-0.28, -0.18],
    petals: 0xffe0bf,
    heart: 0xfff2bd,
    canopies: [0xffdfc8, 0xf7cad3, 0xd9d6ef],
    moss: 0xb5c4a3,
    rockTop: 0xd0b4bb,
    rockBottom: 0x7b6d8b,
    mist: 0xf8e4e2,
    routeName: 'the far observatory',
  },
];

function easeOutBack(t) {
  const c1 = 1.30158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function buildIslandBody(def, random, resources) {
  const root = new THREE.Group();
  const radius = def.radius;
  const height = radius * 1.7;
  const rockBottomColor = new THREE.Color(def.rockBottom).lerp(new THREE.Color(0xa68fa1), 0.3);

  const bodyGeometry = new THREE.CylinderGeometry(radius * 0.92, radius * 0.12, height, 22, 7, false);
  bodyGeometry.translate(0, -height / 2 - 0.09, 0);
  const bodyPositions = bodyGeometry.attributes.position;
  for (let i = 0; i < bodyPositions.count; i += 1) {
    const x = bodyPositions.getX(i);
    const y = bodyPositions.getY(i);
    const z = bodyPositions.getZ(i);
    const radial = Math.hypot(x, z);
    if (radial > 0.02 && y < -0.3) {
      const angle = Math.atan2(z, x);
      const relief = 1 + Math.sin(angle * 5 + y * 1.05) * 0.045 + Math.sin(angle * 11 - y * 0.6) * 0.018;
      bodyPositions.setX(i, x * relief);
      bodyPositions.setZ(i, z * relief);
    }
  }
  bodyGeometry.computeVertexNormals();
  const bodyMaterial = makeVertexColoredRock(bodyGeometry, def.rockTop, rockBottomColor);
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  root.add(body);

  const strataMaterial = new THREE.MeshStandardMaterial({
    color: rockBottomColor,
    roughness: 0.96,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0.42,
  });
  for (let i = 0; i < 5; i += 1) {
    const t = 0.2 + i * 0.16;
    const y = -height * t;
    const radiusAt = THREE.MathUtils.lerp(radius * 0.92, radius * 0.12, t);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusAt * 1.018, radiusAt * 0.985, 0.07 + i * 0.014, 24, 1, true),
      strataMaterial.clone(),
    );
    band.position.y = y;
    band.rotation.y = i * 0.17;
    band.material.color.offsetHSL(0, 0.02, i % 2 === 0 ? 0.06 : -0.025);
    root.add(band);
  }

  const rimGeometry = new THREE.CylinderGeometry(radius * 0.96, radius * 0.9, 0.38, 40, 2);
  const rim = new THREE.Mesh(rimGeometry, softMaterial(def.rockTop, 1, 0.92));
  rim.position.y = -0.08;
  root.add(rim);

  const mossTop = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.93, radius * 0.95, 0.13, 40, 1),
    softMaterial(def.moss, 1, 0.9),
  );
  mossTop.position.y = 0.16;
  root.add(mossTop);

  const mossRimMaterial = softMaterial(def.moss);
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2 + random() * 0.12;
    const puffy = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.18 + random() * 0.27, 1),
      mossRimMaterial.clone(),
    );
    puffy.material.color.offsetHSL(0, 0, (random() - 0.5) * 0.08);
    const edge = radius * (0.9 + random() * 0.065);
    puffy.position.set(Math.cos(angle) * edge, 0.16 + random() * 0.12, Math.sin(angle) * edge);
    puffy.scale.y = 0.5 + random() * 0.25;
    root.add(puffy);
  }

  for (let i = 0; i < 7; i += 1) {
    const angle = random() * Math.PI * 2;
    const y = -height * (0.25 + random() * 0.6);
    const distance = radius * (0.17 + Math.abs(y / height) * 0.3);
    const shard = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.35 + random() * radius * 0.08, 0),
      softMaterial(random() > 0.5 ? def.rockTop : def.rockBottom),
    );
    shard.position.set(Math.cos(angle) * distance, y, Math.sin(angle) * distance);
    shard.scale.set(0.7 + random() * 0.6, 0.45 + random() * 0.9, 0.7 + random() * 0.4);
    shard.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
    root.add(shard);
  }

  for (let i = 0; i < 8; i += 1) {
    const angle = random() * Math.PI * 2;
    const t = 0.18 + random() * 0.58;
    const y = -height * t;
    const radiusAt = THREE.MathUtils.lerp(radius * 0.92, radius * 0.12, t);
    const outcrop = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius * (0.08 + random() * 0.09), 0),
      softMaterial(i % 3 === 0 ? rockBottomColor : def.rockTop, 1, 0.95),
    );
    outcrop.position.set(
      Math.cos(angle) * radiusAt * 0.98,
      y,
      Math.sin(angle) * radiusAt * 0.98,
    );
    outcrop.scale.set(1.3 + random() * 0.9, 0.7 + random() * 1.2, 1.2 + random() * 0.8);
    outcrop.rotation.set(random() * 2, random() * Math.PI, random() * 1.2);
    root.add(outcrop);
  }

  const cloudGroup = new THREE.Group();
  const cloudCount = 18;
  for (let i = 0; i < cloudCount; i += 1) {
    const angle = random() * Math.PI * 2;
    const distance = radius * (0.35 + random() * 1.05);
    const cloud = createCloudSprite(
      resources.cloudTextures[i % resources.cloudTextures.length],
      i % 3 === 0 ? 0xe3e8f4 : def.mist,
      0.22 + random() * 0.28,
    );
    const baseSize = radius * (0.75 + random() * 0.72);
    cloud.scale.set(baseSize * (1.2 + random() * 0.6), baseSize * (0.36 + random() * 0.22), 1);
    cloud.position.set(
      Math.cos(angle) * distance,
      -radius * (0.78 + random() * 0.72),
      Math.sin(angle) * distance,
    );
    cloud.userData.baseX = cloud.position.x;
    cloud.userData.baseZ = cloud.position.z;
    cloud.material.rotation = (random() - 0.5) * 0.18;
    cloudGroup.add(cloud);
  }
  root.add(cloudGroup);

  const underGlow = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.82, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffe2ca,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  underGlow.rotation.x = Math.PI / 2;
  underGlow.position.y = -height * 0.54;
  root.add(underGlow);

  return { root, cloudGroup, height };
}

export function createIsland(def, index, resources) {
  const random = mulberry32(90210 + index * 137);
  const { root, cloudGroup } = buildIslandBody(def, random, resources);
  root.position.set(...def.position);
  root.rotation.y = def.rotation ?? (random() - 0.5) * 0.3;
  const surfaceY = 0.23;
  const scaleFactor = def.radius / 6.2;

  const tree = createGardenTree(def.tree, {
    random,
    glowTexture: resources.glowTexture,
    canopyColors: def.canopies,
    colors: def.canopies,
    height: def.tree === 'spire' ? 1.25 : 2.3,
  });
  tree.position.set(def.treeOffset[0] * def.radius, surfaceY, def.treeOffset[1] * def.radius);
  tree.scale.setScalar(0.86 + scaleFactor * 0.2);
  root.add(tree);

  const blossom = createBlossom({
    petalColor: def.petals,
    centerColor: def.heart,
    glowTexture: resources.glowTexture,
    scale: 1.55 + scaleFactor * 0.65,
  });
  blossom.position.set(def.flower[0] * def.radius, surfaceY, def.flower[1] * def.radius);
  root.add(blossom);

  const gardenMotes = scatterGarden(root, {
    random,
    radius: def.radius,
    surfaceY,
    colors: [def.petals, def.heart, 0xd7d2f2],
    glowTexture: resources.glowTexture,
  });

  const vines = createIslandVines({
    random,
    radius: def.radius,
    glowTexture: resources.glowTexture,
    colors: [def.petals, def.heart, def.canopies[0]],
  });
  root.add(vines);

  const accessoryScale = 0.78 + scaleFactor * 0.23;
  const pods = createSeedPods({ glowTexture: resources.glowTexture, color: def.heart });
  pods.position.set(-0.02 * def.radius, surfaceY, 0.53 * def.radius);
  pods.scale.setScalar(0.001);
  pods.userData.restScale = accessoryScale;
  root.add(pods);

  const chimes = createChimeGarden({ glowTexture: resources.glowTexture });
  chimes.position.set(0.51 * def.radius, surfaceY, -0.37 * def.radius);
  chimes.rotation.y = -0.3;
  chimes.scale.setScalar(0.001);
  chimes.userData.restScale = accessoryScale;
  root.add(chimes);

  const pavilion = createPavilion({ glowTexture: resources.glowTexture });
  pavilion.position.set(-0.54 * def.radius, surfaceY, 0.14 * def.radius);
  pavilion.rotation.y = 0.48;
  pavilion.scale.setScalar(0.001);
  pavilion.userData.restScale = accessoryScale;
  root.add(pavilion);

  const arch = createStoneArch({ random });
  arch.position.set(-0.03 * def.radius, surfaceY, -0.05 * def.radius);
  arch.rotation.y = 0.3;
  arch.scale.setScalar(0.74 + scaleFactor * 0.2);
  root.add(arch);

  const revealables = [
    { object: pods, order: 0, label: 'seed pods', progress: 0, delay: 0.0 },
    { object: chimes, order: 1, label: 'singing wind chimes', progress: 0, delay: 0.15 },
    { object: pavilion, order: 2, label: 'a glass pavilion', progress: 0, delay: 0.3 },
  ];

  const island = {
    def,
    index,
    name: def.name,
    root,
    blossom,
    tree,
    cloudGroup,
    gardenMotes,
    vines,
    pods,
    chimes,
    pavilion,
    revealables,
    revealLevel: 0,
    phase: random() * Math.PI * 2,
    baseY: def.position[1],
    surfaceY,
    hover: 0,
    chimeSing: 0,
    anchor: new THREE.Vector3(),
  };

  blossom.userData.island = island;
  blossom.userData.targetIndex = (index + 1) % ISLAND_DEFS.length;

  return island;
}

export function revealIsland(island) {
  const previous = island.revealLevel;
  island.revealLevel = Math.min(3, island.revealLevel + 1);
  const revealed = island.revealables.find((entry) => entry.order === previous);
  if (revealed) {
    entryKick(revealed);
  }
  if (island.revealLevel >= 2) {
    island.chimeSing = 1;
    island.chimes.userData.sing = 1;
  }
  return revealed?.label ?? null;
}

function entryKick(entry) {
  entry.progress = Math.max(0.001, entry.progress);
  entry.object.userData.revealBoost = 1;
}

export function updateIsland(island, dt, time) {
  const { root, blossom, tree, gardenMotes, revealables } = island;
  const bob = Math.sin(time * 0.42 + island.phase) * 0.16;
  root.position.y = island.baseY + bob;
  root.rotation.z = Math.sin(time * 0.23 + island.phase) * 0.0035;
  root.rotation.x = Math.cos(time * 0.19 + island.phase) * 0.0025;

  const flowerData = blossom.userData;
  flowerData.hover = THREE.MathUtils.damp(flowerData.hover, island.hover, 7, dt);
  flowerData.pulse = Math.max(0, flowerData.pulse - dt * 1.8);
  const breathe = 1 + Math.sin(time * 1.1 + island.phase) * 0.018;
  flowerData.head.scale.setScalar((1.55 + island.def.radius / 6.2 * 0.65) * breathe * (1 + flowerData.hover * 0.09 + flowerData.pulse * 0.16));
  flowerData.head.rotation.y += dt * (0.035 + flowerData.hover * 0.04);
  flowerData.glow.material.opacity = 0.5 + Math.sin(time * 1.4 + island.phase) * 0.12 + flowerData.hover * 0.25 + flowerData.pulse * 0.3;

  if (tree.userData.puffs) {
    tree.userData.puffs.forEach((puff, puffIndex) => {
      const q = puffIndex * 0.71;
      puff.position.y = puff.userData.baseY + Math.sin(time * 0.55 + q) * 0.025;
      puff.rotation.z = Math.sin(time * 0.3 + q) * 0.018;
    });
  }

  island.gardenMotes.children.forEach((mote) => {
    mote.position.y += Math.sin(time * 0.8 + mote.userData.phase) * 0.0014;
    mote.material.opacity = 0.18 + (Math.sin(time * 1.3 + mote.userData.phase) * 0.5 + 0.5) * 0.25;
  });

  island.vines.children.forEach((child, vineIndex) => {
    if (child.isMesh && child.geometry.type === 'SphereGeometry') {
      child.scale.setScalar(1 + Math.sin(time * 1.1 + vineIndex) * 0.08);
    }
  });

  revealables.forEach((entry) => {
    const active = island.revealLevel > entry.order;
    if (active) entry.progress = Math.min(1, entry.progress + dt * (0.74 - entry.order * 0.06));
    const revealScale = entry.progress === 0 ? 0.001 : Math.max(0.001, easeOutBack(entry.progress));
    const rest = entry.object.userData.restScale;
    entry.object.scale.setScalar(revealScale * rest);
    entry.object.visible = entry.progress > 0.001;
    if (entry.object.userData.revealBoost > 0) {
      entry.object.userData.revealBoost = Math.max(0, entry.object.userData.revealBoost - dt * 0.8);
    }
  });

  const chime = island.chimes;
  chime.userData.sing = Math.max(0, (chime.userData.sing || 0) - dt * 0.08);
  chime.userData.rods.forEach((rod) => {
    const phase = rod.userData.phase;
    const energy = chime.userData.sing;
    rod.rotation.z = rod.userData.baseRotation + Math.sin(time * 1.35 + phase) * (0.018 + energy * 0.065);
    rod.rotation.x = Math.cos(time * 1.1 + phase * 0.7) * (0.012 + energy * 0.04);
  });

  if (island.pavilion.userData.seed) {
    const seed = island.pavilion.userData.seed;
    seed.material.emissiveIntensity = 1.5 + Math.sin(time * 1.6 + island.phase) * 0.6;
    seed.position.y = 0.48 + Math.sin(time * 1.2 + island.phase) * 0.035;
    island.pavilion.userData.innerGlow.material.opacity = 0.35 + Math.sin(time * 1.4 + island.phase) * 0.12;
  }
  island.cloudGroup.children.forEach((cloud, cloudIndex) => {
    cloud.position.x = cloud.userData.baseX + Math.sin(time * 0.17 + cloudIndex) * 0.08;
    cloud.position.z = cloud.userData.baseZ + Math.cos(time * 0.14 + cloudIndex * 1.3) * 0.05;
  });
}

export function refreshAnchors(islands) {
  islands.forEach((island) => {
    island.root.updateWorldMatrix(true, true);
    const point = new THREE.Vector3();
    island.blossom.userData.head.getWorldPosition(point);
    point.y += 0.1;
    island.anchor.copy(point);
  });
}
