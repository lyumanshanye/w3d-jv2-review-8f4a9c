import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GardenAudio } from './lib/audio.js';
import { makeCloudTexture, makeGlowTexture } from './lib/textures.js';
import { createIsland, ISLAND_DEFS, refreshAnchors, revealIsland, updateIsland } from './world/islands.js';
import { MarbleSystem } from './world/marbles.js';
import {
  createDistantIslets,
  createFallingPetals,
  createMistField,
  createPollen,
  createSky,
  updateMistField,
} from './world/sky.js';
import { createRoutes, routeObjectGroup, updateRoutes } from './world/tubes.js';

const canvas = document.querySelector('#webgl');
const loader = document.querySelector('#loader');
const hoverLabel = document.querySelector('#hover-label');
const hoverName = hoverLabel.querySelector('.hover-label-name');
const toast = document.querySelector('#toast');
const toastText = toast.querySelector('.toast-text');
const soundButton = document.querySelector('#sound-toggle');
const soundLabel = soundButton.querySelector('.sound-label');
const guideKicker = document.querySelector('.guide-kicker');
const guideCopy = document.querySelector('.guide-copy');
const awakening = document.querySelector('#awakening');
const debugMode = new URLSearchParams(window.location.search).has('debug');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xc9a4b7, 0.0056);

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 380);
camera.position.set(2.5, 16.5, 46);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 8.8, -1.5);
controls.enableDamping = true;
controls.dampingFactor = 0.035;
controls.enablePan = false;
controls.rotateSpeed = 0.34;
controls.zoomSpeed = 0.46;
controls.minDistance = 24;
controls.maxDistance = 82;
controls.minPolarAngle = 0.72;
controls.maxPolarAngle = 1.52;
controls.autoRotate = !debugMode && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
controls.autoRotateSpeed = 0.24;

const glowTexture = makeGlowTexture(160);
const cloudTextures = [makeCloudTexture(11)];
cloudTextures.push(makeCloudTexture(29));
cloudTextures.push(makeCloudTexture(87));
const resources = { glowTexture, cloudTextures };

const sky = createSky(resources);
scene.add(sky);

const mist = createMistField(resources);
scene.add(mist.group);

const pollen = createPollen(resources);
const fallingPetals = createFallingPetals(resources);
const distantIslets = createDistantIslets(resources);
scene.add(pollen, fallingPetals, distantIslets);

const hemisphere = new THREE.HemisphereLight(0xffded7, 0x8a7e9c, 1.05);
scene.add(hemisphere);

const dawnLight = new THREE.DirectionalLight(0xffcba9, 1.7);
dawnLight.position.set(-21, 28, 18);
scene.add(dawnLight);

const skyFill = new THREE.DirectionalLight(0xaabfe9, 0.62);
skyFill.position.set(20, 6, -18);
scene.add(skyFill);

const rimLight = new THREE.DirectionalLight(0xf0b7c7, 0.48);
rimLight.position.set(8, -10, 20);
scene.add(rimLight);

const islands = ISLAND_DEFS.map((definition, index) => {
  const island = createIsland(definition, index, resources);
  scene.add(island.root);
  const hit = island.blossom.userData.hit;
  hit.userData.island = island;
  return island;
});

refreshAnchors(islands);

const routes = createRoutes(islands, resources);
scene.add(routeObjectGroup(routes));

const audio = new GardenAudio();
let toastTimer = 0;
let firstLaunch = true;

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function showToast(message, duration = 3000) {
  toastText.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), duration);
}

function showHover(island, x, y) {
  if (!island) {
    hoverLabel.classList.remove('is-visible');
    canvas.style.cursor = 'grab';
    return;
  }
  hoverName.textContent = island.def.name;
  hoverLabel.style.left = `${x}px`;
  hoverLabel.style.top = `${y}px`;
  hoverLabel.classList.add('is-visible');
  canvas.style.cursor = 'pointer';
}

function onArrival(route) {
  const island = route.to;
  const revealLevelBefore = island.revealLevel;
  const discovered = revealIsland(island);
  island.blossom.userData.pulse = 1;
  audio.playArrival(island.index, island.revealLevel);

  if (revealLevelBefore >= 3) {
    showToast(`${island.name} glows softly, already awake`, 2400);
  } else if (discovered === 'seed pods') {
    showToast(`Seed pods open at ${island.name}`, 2900);
  } else if (discovered === 'singing wind chimes') {
    showToast(`Wind chimes begin to sing at ${island.name}`, 3200);
  } else if (discovered === 'a glass pavilion') {
    showToast(`A tiny glass pavilion wakes at ${island.name}`, 3400);
  }

  if (islands.every((entry) => entry.revealLevel >= 3)) {
    window.setTimeout(() => awakening.classList.add('is-visible'), 900);
  }
}

const marbleSystem = new MarbleSystem(scene, resources, onArrival);

function launchFrom(island) {
  if (!island) return;
  const route = routes[island.index];
  const launched = marbleSystem.launch(route);
  if (!launched) {
    showToast('Too many marbles are wandering at once', 1800);
    return;
  }
  island.hover = 1;
  island.blossom.userData.pulse = 1;
  audio.playLaunch(island.index);
  showToast(`A marble drifts toward ${route.to.name}`, 2400);
  if (firstLaunch) {
    firstLaunch = false;
    guideKicker.textContent = 'Threaded by light';
    guideCopy.textContent = 'Follow the marble across the archipelago';
  }
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-2, -2);
const hitTargets = islands.map((island) => island.blossom.userData.hit);
let pointerInside = false;
let pointerDown = false;
let dragDistance = 0;
let downPosition = { x: 0, y: 0 };
let hoveredIsland = null;
let pointerScreen = { x: 0, y: 0 };

function setPointer(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  pointerScreen.x = event.clientX;
  pointerScreen.y = event.clientY;
}

function pickIsland() {
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(hitTargets, false);
  return intersections.length ? intersections[0].object.userData.island : null;
}

canvas.addEventListener('pointerenter', (event) => {
  pointerInside = true;
  setPointer(event);
});

canvas.addEventListener('pointermove', (event) => {
  pointerInside = true;
  setPointer(event);
  if (pointerDown) {
    dragDistance += Math.abs(event.movementX || 0) + Math.abs(event.movementY || 0);
  }
  if (hoveredIsland) showHover(hoveredIsland, event.clientX, event.clientY);
});

canvas.addEventListener('pointerleave', () => {
  pointerInside = false;
  if (!pointerDown) {
    hoveredIsland = null;
    showHover(null);
  }
});

canvas.addEventListener('pointerdown', (event) => {
  pointerDown = true;
  dragDistance = 0;
  downPosition = { x: event.clientX, y: event.clientY };
  setPointer(event);
});

canvas.addEventListener('pointerup', (event) => {
  pointerDown = false;
  setPointer(event);
  const moved = Math.hypot(event.clientX - downPosition.x, event.clientY - downPosition.y);
  if (moved < 7 && dragDistance < 12) {
    launchFrom(pickIsland());
  }
  dragDistance = 0;
  if (!pointerInside) showHover(null);
});

canvas.addEventListener('pointercancel', () => {
  pointerDown = false;
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

soundButton.addEventListener('click', async () => {
  const next = !audio.enabled;
  await audio.setEnabled(next);
  soundButton.setAttribute('aria-pressed', String(next));
  soundButton.setAttribute('aria-label', next ? 'Turn sound off' : 'Turn sound on');
  soundLabel.textContent = next ? 'Sound on' : 'Sound off';
});

const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.46,
  0.72,
  0.86,
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

function handleResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  composer.setSize(window.innerWidth, window.innerHeight);
  pollen.material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
  fallingPetals.material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
}
window.addEventListener('resize', handleResize);

if (window.innerWidth < 760) {
  camera.position.set(2, 17.5, 58);
  controls.target.set(0, 8.5, -2);
  camera.fov = 53;
  camera.updateProjectionMatrix();
}

const clock = new THREE.Clock();
let elapsed = 0;
let frameCount = 0;

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05) * (debugMode ? 5 : 1);
  elapsed += dt;
  frameCount += 1;

  islands.forEach((island) => updateIsland(island, dt, elapsed));
  updateRoutes(routes, dt, elapsed);
  marbleSystem.update(dt, elapsed);
  updateMistField(mist, elapsed);

  sky.material.uniforms.uTime.value = elapsed;
  pollen.material.uniforms.uTime.value = elapsed;
  fallingPetals.material.uniforms.uTime.value = elapsed;

  distantIslets.children.forEach((islet, index) => {
    islet.position.y = islet.userData.baseY + Math.sin(elapsed * 0.22 + islet.userData.phase) * 0.35;
    islet.rotation.y = Math.sin(elapsed * 0.08 + index) * 0.08;
  });

  if (pointerInside) {
    const nextHovered = pointerDown ? null : pickIsland();
    if (nextHovered !== hoveredIsland) {
      hoveredIsland = nextHovered;
      showHover(hoveredIsland, pointerScreen.x, pointerScreen.y);
    } else if (hoveredIsland) {
      showHover(hoveredIsland, pointerScreen.x, pointerScreen.y);
    }
  }

  islands.forEach((island) => {
    island.hover = hoveredIsland === island ? 1 : 0;
  });

  controls.update();
  bloomPass.strength = 0.44 + Math.sin(elapsed * 0.24) * 0.03 + Math.min(0.1, marbleSystem.marbles.length * 0.022);
  composer.render();

  if (frameCount === 1) {
    window.setTimeout(() => loader.classList.add('is-hidden'), 720);
  }

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

if (debugMode) {
  window.__cloudGardens = {
    islands,
    routes,
    marbleSystem,
    revealIsland,
    camera,
    controls,
    step(seconds = 1) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      for (let stepIndex = 0; stepIndex < steps; stepIndex += 1) {
        islands.forEach((island) => updateIsland(island, 0.05, elapsed + stepIndex * 0.05));
        updateRoutes(routes, 0.05, elapsed + stepIndex * 0.05);
        marbleSystem.update(0.05, elapsed + stepIndex * 0.05);
      }
    },
    screenPosition(index) {
      const point = new THREE.Vector3();
      islands[index].blossom.userData.head.getWorldPosition(point);
      point.project(camera);
      return {
        x: (point.x * 0.5 + 0.5) * window.innerWidth,
        y: (-point.y * 0.5 + 0.5) * window.innerHeight,
      };
    },
  };
}

window.addEventListener('beforeunload', () => {
  audio.context?.close();
});
