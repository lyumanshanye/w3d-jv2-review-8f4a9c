import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  DEFAULT_SETTINGS,
  SETTING_META,
  SIZE,
  rawSample,
  roundedNormal
} from './normal-model.js';

const viewport = document.querySelector('#viewport');
const settingsRoot = document.querySelector('#settings');
const status = document.querySelector('#status');
const probeU = document.querySelector('#probe-u');
const probeV = document.querySelector('#probe-v');
const probeUValue = document.querySelector('#probe-u-value');
const probeVValue = document.querySelector('#probe-v-value');
const probeResult = document.querySelector('#probe-result');
const pipelineSteps = document.querySelector('#pipeline-steps');

const settings = { ...DEFAULT_SETTINGS };

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e151d);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(0, 0, 6);
// Match the vertical field of view to the 4-unit plane at this distance.
camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(2.15 / 6));
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
viewport.appendChild(renderer.domElement);

// The documented default pose is the starting view. OrbitControls may zoom only,
// keeping the head-on tangent frame visible.
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableRotate = false;
controls.enablePan = false;
controls.enableDamping = false;
controls.minDistance = 3.2;
controls.maxDistance = 12;
controls.update();

scene.add(new THREE.HemisphereLight(0xa7c4dc, 0x1b1f26, 0.35));

const light = new THREE.DirectionalLight(0xffffff, 2.1);
light.position.set(2, 3, 5);
scene.add(light);

const fixtureTexture = createFixtureTexture();
const uniforms = {
  normalFixture: { value: fixtureTexture },
  uScaleBias: { value: settings.scaleBias ? 1 : 0 },
  uFlipX: { value: settings.flipX ? 1 : 0 },
  uFlipY: { value: settings.flipY ? 1 : 0 },
  uFlipZ: { value: settings.flipZ ? 1 : 0 },
  uGenerateZ: { value: settings.generateZ ? 1 : 0 }
};

const material = new THREE.MeshStandardMaterial({
  color: 0x8d949d,
  roughness: 0.62,
  metalness: 0.04
});

material.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader.replace(
    '#include <common>',
    '#include <common>\nvarying vec2 vSurfaceUv;'
  );
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    '#include <uv_vertex>\nvSurfaceUv = uv;'
  );
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <common>',
    `#include <common>
    varying vec2 vSurfaceUv;
    uniform sampler2D normalFixture;
    uniform float uScaleBias;
    uniform float uFlipX;
    uniform float uFlipY;
    uniform float uFlipZ;
    uniform float uGenerateZ;`
  );
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
    {
      vec3 fixture = texture2D(normalFixture, vSurfaceUv).rgb;
      vec3 n = mix(fixture, fixture * 2.0 - 1.0, uScaleBias);
      n.x *= mix(1.0, -1.0, uFlipX);
      n.y *= mix(1.0, -1.0, uFlipY);
      n.z *= mix(1.0, -1.0, uFlipZ);
      if (uGenerateZ > 0.5) {
        float xyLength = length(n.xy);
        if (xyLength > 1.0) n.xy /= xyLength;
        n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy)));
      }
      n = normalize(n);
      // N is +Z, T is +X and B is +Y in world space. Object and tangent
      // normals therefore share the same world coefficients on this plane.
      vec3 worldNormal = n;
      normal = normalize((viewMatrix * vec4(worldNormal, 0.0)).xyz);
    }`
  );
};

const geometry = new THREE.PlaneGeometry(4, 4, 64, 64);
const plane = new THREE.Mesh(geometry, material);
plane.position.set(0, 0, 0);
scene.add(plane);

let probeMarker = null;

function createFixtureTexture() {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let j = 0; j < SIZE; j++) {
    const v = j / (SIZE - 1);
    for (let i = 0; i < SIZE; i++) {
      const u = i / (SIZE - 1);
      const [r, g, b] = rawSample(u, v);
      const offset = (j * SIZE + i) * 4;
      data[offset] = Math.round(r * 255);
      data[offset + 1] = Math.round(g * 255);
      data[offset + 2] = Math.round(b * 255);
      data[offset + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.colorSpace = THREE.NoColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

function drawMapPreview() {
  const canvas = document.querySelector('#map-preview');
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(SIZE, SIZE);
  for (let j = 0; j < SIZE; j++) {
    const v = j / (SIZE - 1);
    for (let i = 0; i < SIZE; i++) {
      const u = i / (SIZE - 1);
      const [r, g, b] = rawSample(u, v);
      const offset = (j * SIZE + i) * 4;
      image.data[offset] = Math.round(r * 255);
      image.data[offset + 1] = Math.round(g * 255);
      image.data[offset + 2] = Math.round(b * 255);
      image.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function createProbeMarker() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#72e1c0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(32, 32, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#72e1c0';
  ctx.beginPath();
  ctx.arc(32, 32, 3, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const marker = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false
  }));
  marker.scale.set(0.22, 0.22, 1);
  return marker;
}

function positionProbeMarker() {
  if (!probeMarker) return;
  probeMarker.position.set(
    (Number(probeU.value) - 0.5) * 4,
    (Number(probeV.value) - 0.5) * 4,
    0.03
  );
}

const pipelineLabels = [
  ['scaleBias', 'scale/bias'],
  ['flipX', 'flip x'],
  ['flipY', 'flip y'],
  ['flipZ', 'flip z'],
  ['generateZ', 'generate z'],
  ['normalize', 'normalize'],
  ['objectSpace', 'world']
];

function buildUI() {
  for (const [key, label, detail] of SETTING_META) {
    const row = document.createElement('label');
    row.className = 'toggle';
    const text = document.createElement('span');
    text.className = 'toggle-text';
    const name = document.createElement('span');
    name.className = 'toggle-name';
    name.textContent = label;
    const description = document.createElement('span');
    description.className = 'toggle-detail';
    description.textContent = detail;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = key;
    input.checked = settings[key];
    const switchView = document.createElement('span');
    switchView.className = 'switch';
    switchView.setAttribute('aria-hidden', 'true');
    input.addEventListener('change', (event) => {
      settings[key] = event.target.checked;
      update();
    });
    text.append(name, description);
    row.append(text, input, switchView);
    settingsRoot.appendChild(row);
  }

  pipelineSteps.innerHTML = pipelineLabels
    .map(([key, label]) => `<li data-step="${key}">${label}</li>`)
    .join('');
}

function setPipelineState() {
  for (const step of pipelineSteps.children) {
    const key = step.dataset.step;
    const active = key === 'normalize' || key === 'objectSpace' || settings[key];
    step.classList.toggle('active', active);
  }
}

function updateUniforms() {
  for (const key of ['scaleBias', 'flipX', 'flipY', 'flipZ', 'generateZ']) {
    const uniformName = `u${key[0].toUpperCase()}${key.slice(1)}`;
    uniforms[uniformName].value = settings[key] ? 1 : 0;
  }
}

function updateProbe() {
  const u = Number(probeU.value);
  const v = Number(probeV.value);
  const normal = roundedNormal(u, v, settings);
  probeUValue.textContent = u.toFixed(3);
  probeVValue.textContent = v.toFixed(3);
  probeResult.textContent = `x ${normal.x.toFixed(4)}   y ${normal.y.toFixed(4)}   z ${normal.z.toFixed(4)}`;
}

function update() {
  updateUniforms();
  setPipelineState();
  updateProbe();
  positionProbeMarker();
  const isDefault = Object.entries(DEFAULT_SETTINGS).every(([key, value]) => settings[key] === value);
  status.textContent = isDefault ? 'Defaults active' : 'Custom settings';
  renderer.render(scene, camera);
}

function resize() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

window.probeNormal = (u, v) => roundedNormal(Number(u), Number(v), settings);
window.getSettings = () => ({ ...settings });

document.querySelector('#reset').addEventListener('click', () => {
  Object.assign(settings, DEFAULT_SETTINGS);
  for (const input of settingsRoot.querySelectorAll('input')) {
    input.checked = settings[input.name];
  }
  update();
});

probeU.addEventListener('input', () => {
  updateProbe();
  positionProbeMarker();
  renderer.render(scene, camera);
});
probeV.addEventListener('input', () => {
  updateProbe();
  positionProbeMarker();
  renderer.render(scene, camera);
});
controls.addEventListener('change', () => renderer.render(scene, camera));
window.addEventListener('resize', resize);
window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() !== 'r' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target instanceof HTMLInputElement) return;
  document.querySelector('#reset').click();
});

buildUI();
drawMapPreview();
probeMarker = createProbeMarker();
scene.add(probeMarker);
resize();
update();
