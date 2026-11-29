import * as THREE from 'three';
import {
  makeLeafGeometry,
  makePetalGeometry,
} from '../lib/textures.js';
import {
  createGlowSprite,
  glowMaterial,
  palette,
  softMaterial,
} from '../lib/materials.js';

const petalGeometry = makePetalGeometry();
const leafGeometry = makeLeafGeometry();

function tubeFromPoints(points, radius, material, segments = 24) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, segments, radius, 5, false);
  return new THREE.Mesh(geometry, material);
}

export function createBlossom({ petalColor, centerColor, glowTexture, scale = 1, leaves = true }) {
  const root = new THREE.Group();
  const stemMaterial = softMaterial(0x78958a);
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.48, 0.03),
    new THREE.Vector3(-0.04, 0.96, -0.02),
    new THREE.Vector3(0.1, 1.45, 0.04),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 20, 0.025, 5, false), stemMaterial);
  root.add(stem);

  if (leaves) {
    const leafMaterial = new THREE.MeshStandardMaterial({
      color: 0x93b7a4,
      roughness: 0.8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const leafA = new THREE.Mesh(leafGeometry, leafMaterial);
    leafA.position.set(0.015, 0.48, 0);
    leafA.rotation.set(0.25, 0.4, -1.22);
    leafA.scale.setScalar(0.38);
    root.add(leafA);
    const leafB = leafA.clone();
    leafB.position.set(-0.02, 0.84, 0.01);
    leafB.rotation.set(-0.2, 2.45, 1.18);
    leafB.scale.setScalar(0.32);
    root.add(leafB);
  }

  const head = new THREE.Group();
  head.position.set(0.1, 1.49, 0.04);
  head.scale.setScalar(scale);
  root.add(head);

  const outerPetalMaterial = new THREE.MeshStandardMaterial({
    color: petalColor,
    emissive: new THREE.Color(petalColor).multiplyScalar(0.18),
    emissiveIntensity: 1.05,
    roughness: 0.5,
    metalness: 0,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
  });
  const innerPetalMaterial = outerPetalMaterial.clone();
  innerPetalMaterial.color = new THREE.Color(petalColor).lerp(new THREE.Color(palette.cream), 0.28);
  innerPetalMaterial.opacity = 0.88;

  const petals = [];
  for (let i = 0; i < 8; i += 1) {
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeometry, outerPetalMaterial);
    petal.scale.setScalar(0.8);
    petal.rotation.x = -Math.PI / 2 + 0.31;
    petal.position.y = 0.035;
    pivot.add(petal);
    head.add(pivot);
    petals.push(petal);
  }

  for (let i = 0; i < 5; i += 1) {
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 5) * Math.PI * 2 + 0.35;
    const petal = new THREE.Mesh(petalGeometry, innerPetalMaterial);
    petal.scale.setScalar(0.53);
    petal.rotation.x = -Math.PI / 2 + 0.75;
    petal.position.y = 0.11;
    pivot.add(petal);
    head.add(pivot);
    petals.push(petal);
  }

  const heartMaterial = new THREE.MeshStandardMaterial({
    color: centerColor,
    emissive: centerColor,
    emissiveIntensity: 2.4,
    roughness: 0.24,
  });
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), heartMaterial);
  heart.position.y = 0.15;
  head.add(heart);

  const glow = createGlowSprite(glowTexture, centerColor, 1.05, 0.42);
  glow.position.y = 0.15;
  head.add(glow);

  for (let i = 0; i < 7; i += 1) {
    const stamen = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 5, 4),
      new THREE.MeshBasicMaterial({ color: 0xfff1bd }),
    );
    const angle = (i / 7) * Math.PI * 2;
    stamen.position.set(Math.cos(angle) * 0.19, 0.18, Math.sin(angle) * 0.19);
    head.add(stamen);
  }

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 12, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hit.position.copy(head.position);
  hit.position.y += 0.1;
  root.add(hit);

  root.userData = {
    head,
    hit,
    petals,
    heart,
    glow,
    hover: 0,
    pulse: 0,
    baseHeadY: head.position.y,
  };
  return root;
}

export function createSeedPods({ glowTexture, color = 0xffd7ad }) {
  const root = new THREE.Group();
  const stems = [
    { x: -0.42, z: 0.06, h: 1.15, tilt: -0.16 },
    { x: 0.04, z: -0.24, h: 1.45, tilt: 0.05 },
    { x: 0.4, z: 0.18, h: 0.96, tilt: 0.2 },
    { x: -0.08, z: 0.31, h: 0.76, tilt: -0.06 },
  ];
  const stemMaterial = softMaterial(0x7f9d8d);
  const podMaterial = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color).multiplyScalar(0.55),
    emissiveIntensity: 0.8,
    roughness: 0.28,
    metalness: 0.03,
    transparent: true,
    opacity: 0.94,
  });

  stems.forEach((spec, index) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(spec.x, 0, spec.z),
      new THREE.Vector3(spec.x + spec.tilt * 0.42, spec.h * 0.4, spec.z + 0.03),
      new THREE.Vector3(spec.x + spec.tilt, spec.h, spec.z - 0.03),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.017, 4, false), stemMaterial));

    const pod = new THREE.Group();
    const tip = curve.getPointAt(1);
    pod.position.copy(tip);
    pod.rotation.z = spec.tilt * 0.8;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9), podMaterial.clone());
    body.scale.set(0.78, 1.85, 0.78);
    pod.add(body);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.082, 0.2, 7),
      new THREE.MeshStandardMaterial({ color: 0xd9b7a4, roughness: 0.7 }),
    );
    cap.position.y = 0.27;
    pod.add(cap);
    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(0.077, 0.008, 4, 12, Math.PI * 1.25),
      new THREE.MeshBasicMaterial({ color: 0xfff2c7, transparent: true, opacity: 0.65 }),
    );
    seam.rotation.x = Math.PI / 2;
    pod.add(seam);
    const aura = createGlowSprite(glowTexture, color, 0.7, 0.35);
    pod.add(aura);
    pod.userData.phase = index * 1.7;
    root.add(pod);
  });
  root.userData.pods = root.children.filter((child) => child.isGroup);
  return root;
}

export function createChimeGarden({ glowTexture }) {
  const root = new THREE.Group();
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b778c,
    roughness: 0.55,
    metalness: 0.12,
  });
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.82, 0, 0),
    new THREE.Vector3(-0.83, 1.18, 0),
    new THREE.Vector3(-0.48, 1.62, 0),
    new THREE.Vector3(0, 1.76, 0),
    new THREE.Vector3(0.48, 1.62, 0),
    new THREE.Vector3(0.83, 1.18, 0),
    new THREE.Vector3(0.82, 0, 0),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 46, 0.026, 6, false), frameMaterial));

  const beadsMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2c6bc,
    emissive: 0xe4a7a5,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  const rods = [];
  const rodColors = [0xd3e9e4, 0xf6d6ca, 0xe3d5f0, 0xcce8dc, 0xffe8c2];
  const xs = [-0.56, -0.28, 0, 0.28, 0.56];
  xs.forEach((x, index) => {
    const topY = 1.68 - Math.pow(Math.abs(x) / 0.83, 2) * 0.31;
    const stringLength = 0.2 + index * 0.025;
    const rodLength = 0.66 + (index % 3) * 0.17;
    const rodGroup = new THREE.Group();
    rodGroup.position.set(x, topY - stringLength, 0);

    const stringGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, stringLength, 0),
      new THREE.Vector3(0, 0, 0),
    ]);
    const string = new THREE.Line(
      stringGeo,
      new THREE.LineBasicMaterial({ color: 0xfff7e0, transparent: true, opacity: 0.42 }),
    );
    rodGroup.add(string);

    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), beadsMaterial);
    rodGroup.add(bead);

    const rodMaterial = new THREE.MeshPhysicalMaterial({
      color: rodColors[index],
      emissive: new THREE.Color(rodColors[index]).multiplyScalar(0.28),
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.74,
      roughness: 0.18,
      metalness: 0.06,
      transmission: 0.16,
      thickness: 0.2,
    });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.029, rodLength, 8), rodMaterial);
    rod.position.y = -rodLength / 2 - 0.04;
    rodGroup.add(rod);

    const glint = createGlowSprite(glowTexture, rodColors[index], 0.42, 0.34);
    glint.position.y = -rodLength + 0.02;
    rodGroup.add(glint);
    rodGroup.userData.phase = index * 0.85;
    rodGroup.userData.baseRotation = (index - 2) * 0.01;
    root.add(rodGroup);
    rods.push(rodGroup);
  });

  root.userData.rods = rods;
  root.userData.sing = 0;
  return root;
}

export function createPavilion({ glowTexture }) {
  const root = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xc7b6c6, roughness: 0.88, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.83, 0.12, 8), stone);
  base.position.y = 0.06;
  root.add(base);

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xd5eeea,
    emissive: 0x9cc9c7,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.23,
    roughness: 0.08,
    metalness: 0.04,
    transmission: 0.45,
    thickness: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x8d7b96,
    roughness: 0.45,
    metalness: 0.22,
  });

  const corners = [
    [-0.46, -0.46],
    [0.46, -0.46],
    [0.46, 0.46],
    [-0.46, 0.46],
  ];
  corners.forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 1.22, 6), frameMaterial);
    post.position.set(x, 0.72, z);
    root.add(post);
  });

  const glassPanels = [
    { pos: [0, 0.72, -0.458], rot: 0 },
    { pos: [0.458, 0.72, 0], rot: Math.PI / 2 },
    { pos: [0, 0.72, 0.458], rot: 0 },
  ];
  glassPanels.forEach((spec) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.05), glassMaterial);
    panel.position.set(...spec.pos);
    panel.rotation.y = spec.rot;
    root.add(panel);
  });

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.86, 0.48, 4),
    new THREE.MeshStandardMaterial({
      color: 0xc7b4d2,
      emissive: 0x6f637d,
      emissiveIntensity: 0.12,
      roughness: 0.5,
      metalness: 0.16,
      flatShading: true,
    }),
  );
  roof.position.y = 1.54;
  roof.rotation.y = Math.PI / 4;
  root.add(roof);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 9, 7),
    new THREE.MeshStandardMaterial({ color: 0xffe5a8, emissive: 0xffcf75, emissiveIntensity: 1.3 }),
  );
  finial.position.y = 1.84;
  root.add(finial);

  const innerGlow = createGlowSprite(glowTexture, 0xffdc9d, 1.15, 0.45);
  innerGlow.position.y = 0.65;
  root.add(innerGlow);

  const seed = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffedbc,
      emissive: 0xffd678,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
  );
  seed.position.y = 0.48;
  root.add(seed);
  root.userData.seed = seed;
  root.userData.innerGlow = innerGlow;

  return root;
}

function createOrbTree({ random, glowTexture, canopyColors, height = 2.5 }) {
  const root = new THREE.Group();
  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0x786773,
    roughness: 0.9,
    flatShading: true,
  });
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, height * 0.28, -0.03),
    new THREE.Vector3(-0.12, height * 0.58, 0.02),
    new THREE.Vector3(0.06, height * 0.76, 0),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 20, 0.11, 7, false), trunkMaterial));

  const branchTips = [];
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 + random() * 0.5;
    const reach = height * (0.32 + random() * 0.2);
    const start = new THREE.Vector3(0.03, height * (0.48 + random() * 0.2), 0);
    const end = new THREE.Vector3(
      Math.cos(angle) * reach,
      height * (0.78 + random() * 0.15),
      Math.sin(angle) * reach,
    );
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 0.18;
    const branchCurve = new THREE.CatmullRomCurve3([start, mid, end]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(branchCurve, 10, 0.038, 5, false), trunkMaterial));
    branchTips.push(end);
  }

  const foliageMaterial = canopyColors.map((color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.75,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0.94,
  }));

  const puffs = [];
  branchTips.forEach((tip, branchIndex) => {
    const count = 4 + Math.floor(random() * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = 0.12 + random() * 0.52;
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.28 + random() * 0.34, 1),
        foliageMaterial[(branchIndex + i) % foliageMaterial.length],
      );
      puff.position.set(
        tip.x + Math.cos(angle) * radius,
        tip.y + (random() - 0.35) * 0.47,
        tip.z + Math.sin(angle) * radius,
      );
      puff.scale.set(1 + random() * 0.35, 0.68 + random() * 0.32, 1 + random() * 0.28);
      puff.userData.baseY = puff.position.y;
      root.add(puff);
      puffs.push(puff);
    }
  });

  const halo = createGlowSprite(glowTexture, canopyColors[0], 2.8, 0.16);
  halo.position.y = height * 0.9;
  root.add(halo);
  root.userData.puffs = puffs;
  return root;
}

function createWillowTree({ random, canopyColors, height = 2.2 }) {
  const root = new THREE.Group();
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x796876, roughness: 0.9, flatShading: true });
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, height * 0.3, 0.03),
    new THREE.Vector3(0.16, height * 0.63, -0.04),
    new THREE.Vector3(0.02, height * 0.82, 0),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 18, 0.09, 6, false), trunkMaterial));
  const crown = new THREE.Vector3(0.02, height * 0.82, 0);

  const leafMaterial = new THREE.MeshStandardMaterial({
    color: canopyColors[0],
    roughness: 0.75,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });
  const leafMaterialB = leafMaterial.clone();
  leafMaterialB.color = new THREE.Color(canopyColors[1] || canopyColors[0]);

  for (let i = 0; i < 15; i += 1) {
    const angle = (i / 15) * Math.PI * 2 + random() * 0.35;
    const reach = 0.7 + random() * 1.35;
    const drop = 1.4 + random() * 1.55;
    const sway = (random() - 0.5) * 0.4;
    const curve = new THREE.CatmullRomCurve3([
      crown.clone(),
      new THREE.Vector3(Math.cos(angle) * reach * 0.65, crown.y + 0.28, Math.sin(angle) * reach * 0.65),
      new THREE.Vector3(Math.cos(angle) * reach, crown.y - 0.12, Math.sin(angle) * reach),
      new THREE.Vector3(Math.cos(angle) * (reach + sway), crown.y - drop, Math.sin(angle) * (reach - sway)),
    ]);
    const strand = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.011, 3, false),
      new THREE.MeshStandardMaterial({ color: 0x809d8e, roughness: 0.8 }),
    );
    root.add(strand);

    for (let leafIndex = 0; leafIndex < 8; leafIndex += 1) {
      const t = 0.22 + leafIndex * 0.095;
      const point = curve.getPointAt(t);
      const leaf = new THREE.Mesh(leafGeometry, leafIndex % 2 ? leafMaterial : leafMaterialB);
      leaf.position.copy(point);
      leaf.rotation.set(0.2 + random() * 0.4, angle + (random() - 0.5) * 1.2, Math.PI + random() * 0.4);
      leaf.scale.setScalar(0.17 + random() * 0.06);
      root.add(leaf);
    }
  }
  return root;
}

function createSpireGarden({ random, glowTexture, colors }) {
  const root = new THREE.Group();
  const stemMaterial = softMaterial(0x789a8d);
  for (let i = 0; i < 10; i += 1) {
    const angle = random() * Math.PI * 2;
    const radius = random() * 1.2;
    const height = 0.7 + random() * 1.4;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x + (random() - 0.5) * 0.15, height * 0.5, z),
      new THREE.Vector3(x + (random() - 0.5) * 0.22, height, z),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.012, 4, false), stemMaterial));
    for (let j = 0; j < 6; j += 1) {
      const bud = new THREE.Mesh(
        new THREE.SphereGeometry(0.045 + random() * 0.025, 6, 5),
        new THREE.MeshStandardMaterial({
          color: colors[(i + j) % colors.length],
          emissive: colors[(i + j) % colors.length],
          emissiveIntensity: 0.28,
          roughness: 0.5,
        }),
      );
      const point = curve.getPointAt(0.5 + j * 0.075);
      bud.position.copy(point);
      bud.position.x += (random() - 0.5) * 0.17;
      bud.position.z += (random() - 0.5) * 0.17;
      root.add(bud);
    }
  }
  const halo = createGlowSprite(glowTexture, colors[0], 2.4, 0.09);
  halo.position.y = 1.2;
  root.add(halo);
  return root;
}

export function createGardenTree(type, options) {
  if (type === 'willow') return createWillowTree(options);
  if (type === 'spire') return createSpireGarden(options);
  return createOrbTree(options);
}

export function scatterGarden(root, { random, radius, surfaceY, colors, glowTexture }) {
  const stemGeo = new THREE.CylinderGeometry(0.009, 0.012, 0.28, 3);
  const headGeo = new THREE.SphereGeometry(0.045, 5, 4);
  const bladeGeo = new THREE.ConeGeometry(0.035, 0.3, 3);
  const count = Math.max(22, Math.floor(radius * 7));
  const stems = new THREE.InstancedMesh(stemGeo, softMaterial(0x88a896), count);
  const heads = new THREE.InstancedMesh(
    headGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, vertexColors: false }),
    count,
  );
  const blades = new THREE.InstancedMesh(bladeGeo, softMaterial(0x8fa99a), Math.floor(count * 0.8));
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const flowerPalette = [palette.cream, palette.blush, palette.lavender, 0xf7d6a9, 0xf1b9c7];

  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const distance = 0.55 + Math.sqrt(random()) * radius * 0.78;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    const stemHeight = 0.18 + random() * 0.26;
    dummy.position.set(x, surfaceY + stemHeight * 0.5, z);
    dummy.scale.set(1, stemHeight / 0.28, 1);
    dummy.rotation.set(0, random() * Math.PI, (random() - 0.5) * 0.2);
    dummy.updateMatrix();
    stems.setMatrixAt(i, dummy.matrix);
    dummy.position.y = surfaceY + stemHeight + 0.03;
    dummy.scale.setScalar(0.65 + random() * 0.9);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
    tint.set(flowerPalette[Math.floor(random() * flowerPalette.length)]);
    heads.setColorAt(i, tint);
  }

  for (let i = 0; i < blades.count; i += 1) {
    const angle = random() * Math.PI * 2;
    const distance = 0.25 + Math.sqrt(random()) * radius * 0.88;
    dummy.position.set(Math.cos(angle) * distance, surfaceY + 0.13, Math.sin(angle) * distance);
    dummy.scale.set(0.7 + random() * 0.8, 0.65 + random() * 1.25, 0.7 + random() * 0.8);
    dummy.rotation.set((random() - 0.5) * 0.4, random() * Math.PI, (random() - 0.5) * 0.28);
    dummy.updateMatrix();
    blades.setMatrixAt(i, dummy.matrix);
  }

  stems.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  blades.instanceMatrix.needsUpdate = true;
  root.add(stems, heads, blades);

  const shrubMaterial = softMaterial(0x9db5a3);
  const shrubColors = [palette.moss, palette.leaf, 0xaab99e, 0xc3c9ac];
  for (let i = 0; i < 8; i += 1) {
    const angle = random() * Math.PI * 2;
    const distance = radius * (0.56 + random() * 0.28);
    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(angle) * distance, surfaceY, Math.sin(angle) * distance);
    const pieces = 3 + Math.floor(random() * 4);
    for (let j = 0; j < pieces; j += 1) {
      const bush = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.18 + random() * 0.24, 1),
        shrubMaterial.clone(),
      );
      bush.material.color.set(shrubColors[Math.floor(random() * shrubColors.length)]);
      bush.position.set((random() - 0.5) * 0.42, 0.1 + random() * 0.2, (random() - 0.5) * 0.42);
      bush.scale.y = 0.65 + random() * 0.3;
      cluster.add(bush);
    }
    root.add(cluster);
  }

  for (let i = 0; i < 5; i += 1) {
    const angle = random() * Math.PI * 2;
    const distance = radius * (0.75 + random() * 0.13);
    const pebble = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.12 + random() * 0.22, 0),
      softMaterial(i % 2 ? 0xb2a5b4 : 0xa69cae),
    );
    pebble.position.set(Math.cos(angle) * distance, surfaceY + 0.08, Math.sin(angle) * distance);
    pebble.scale.set(1, 0.55 + random() * 0.3, 0.8 + random() * 0.3);
    pebble.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
    root.add(pebble);
  }

  const motes = new THREE.Group();
  for (let i = 0; i < 9; i += 1) {
    const sprite = createGlowSprite(glowTexture, colors[i % colors.length], 0.18 + random() * 0.15, 0.32);
    sprite.position.set(
      (random() - 0.5) * radius * 1.45,
      surfaceY + 0.3 + random() * 1.2,
      (random() - 0.5) * radius * 1.45,
    );
    sprite.userData.phase = random() * Math.PI * 2;
    motes.add(sprite);
  }
  root.add(motes);
  return motes;
}

export function createIslandVines({ random, radius, glowTexture, colors }) {
  const root = new THREE.Group();
  const vineMaterial = softMaterial(0x879d8f);
  for (let i = 0; i < 5; i += 1) {
    const angle = random() * Math.PI * 2;
    const spread = radius * (0.15 + random() * 0.34);
    const start = new THREE.Vector3(Math.cos(angle) * spread, -radius * 1.05, Math.sin(angle) * spread);
    const length = 1.4 + random() * 2.3;
    const curve = new THREE.CatmullRomCurve3([
      start,
      new THREE.Vector3(start.x + Math.cos(angle + 0.6) * 0.35, start.y - length * 0.4, start.z + Math.sin(angle + 0.6) * 0.35),
      new THREE.Vector3(start.x + Math.cos(angle - 0.4) * 0.65, start.y - length, start.z + Math.sin(angle - 0.4) * 0.65),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.011, 3, false), vineMaterial));
    const tip = curve.getPointAt(1);
    const bud = new THREE.Mesh(
      new THREE.SphereGeometry(0.065 + random() * 0.04, 7, 5),
      new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        emissive: colors[i % colors.length],
        emissiveIntensity: 0.7,
        roughness: 0.4,
      }),
    );
    bud.position.copy(tip);
    root.add(bud);
    const halo = createGlowSprite(glowTexture, colors[i % colors.length], 0.34, 0.25);
    halo.position.copy(tip);
    root.add(halo);
  }
  return root;
}

export function createStoneArch({ random }) {
  const root = new THREE.Group();
  const material = softMaterial(0xb4a5b6);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.6, 0, 0),
    new THREE.Vector3(-0.5, 0.8, 0.03),
    new THREE.Vector3(0, 1.15, 0),
    new THREE.Vector3(0.5, 0.8, -0.03),
    new THREE.Vector3(0.6, 0, 0),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.055, 5, false), material));
  for (let i = 0; i < 7; i += 1) {
    const bud = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.06 + random() * 0.04, 0),
      softMaterial(0xd7b6c8),
    );
    bud.position.copy(curve.getPointAt(0.1 + i * 0.13));
    bud.position.y += 0.05;
    root.add(bud);
  }
  return root;
}
