// Forja v1 — bake makePerson (3D parametric) → sprite atlas (8 dirs × 2 poses).
// Camera + lighting match style contract (asset-spec.js STYLE).
// Also produces a dye mask atlas for runtime palette recoloring.

import * as THREE from 'three';
import { makePerson } from './kit-people.js';
import { decodePerson, generateLook, PALETTES, STYLE } from './asset-spec.js';

// ---- Config ----
const TILE = 256;
const DIRS = 8;
const POSES = ['stand', 'walk'];
const DIR_LABELS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'];

const DYE_REGIONS = {
  skin:  0xFF0000,
  hair:  0x00FF00,
  shirt: 0x0000FF,
  pants: 0xFFFF00,
  shoes: 0x00FFFF,
  accent: 0xFF00FF,
  detail: 0x808080,
};

// ---- Three.js renderer (offscreen, transparent) ----
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(TILE, TILE);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---- Scene ----
const scene = new THREE.Scene();

// Lighting: warm sun from camera-left/front/top + cool sky fill
const hemi = new THREE.HemisphereLight('#daebf5', '#c8a77e', 1.05);
scene.add(hemi);

const sun = new THREE.DirectionalLight('#fff0d2', 2.55);
sun.position.set(-3, 8, -5);
sun.target.position.set(0, 0.84, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -3; sun.shadow.camera.right = 3;
sun.shadow.camera.top = 3; sun.shadow.camera.bottom = -1;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 20;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 2;
scene.add(sun, sun.target);

const fill = new THREE.DirectionalLight('#bfd8ea', 0.42);
fill.position.set(5, 3, 2);
scene.add(fill);

// Shadow ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 8),
  new THREE.ShadowMaterial({ opacity: 0.22 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ---- Camera (orthographic, style contract) ----
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
const elevRad = THREE.MathUtils.degToRad(STYLE.camera.elevation);
const azRad = THREE.MathUtils.degToRad(STYLE.camera.azimuth);
const camDir = new THREE.Vector3(
  Math.cos(elevRad) * Math.cos(azRad),
  Math.sin(elevRad),
  -Math.cos(elevRad) * Math.sin(azRad)
).normalize();

const frustumH = 2.6;
camera.left = -frustumH / 2;
camera.right = frustumH / 2;
camera.top = frustumH / 2;
camera.bottom = -frustumH / 2;

const lookTarget = new THREE.Vector3(0, 0.84, 0);
camera.position.copy(lookTarget).addScaledVector(camDir, 20);
camera.lookAt(lookTarget);
camera.updateProjectionMatrix();

// ---- Dye mask: replace materials with flat region colors ----
function applyDyeMask(group, opts) {
  const colorMap = new Map();
  const toHex = (c) => new THREE.Color(c).getHexString();

  colorMap.set(toHex(opts.skin || '#c98a5e'), DYE_REGIONS.skin);
  colorMap.set(toHex(opts.hair || '#2b211b'), DYE_REGIONS.hair);
  colorMap.set(toHex(opts.shirt || '#d9d2c2'), DYE_REGIONS.shirt);
  colorMap.set(toHex(opts.pants || '#3b4654'), DYE_REGIONS.pants);
  colorMap.set(toHex(opts.shoes || '#2a2622'), DYE_REGIONS.shoes);
  if (opts.apron) colorMap.set(toHex(opts.apron), DYE_REGIONS.accent);
  if (opts.capColor) colorMap.set(toHex(opts.capColor), DYE_REGIONS.accent);
  if (opts.helmetColor) colorMap.set(toHex(opts.helmetColor), DYE_REGIONS.accent);
  if (opts.bag?.color) colorMap.set(toHex(opts.bag.color), DYE_REGIONS.accent);
  if (opts.skirtColor) colorMap.set(toHex(opts.skirtColor), DYE_REGIONS.pants);

  group.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const hex = child.material.color?.getHexString();
    const region = hex ? (colorMap.get(hex) ?? DYE_REGIONS.detail) : DYE_REGIONS.detail;
    child.material = new THREE.MeshBasicMaterial({ color: region });
    child.castShadow = false;
    child.receiveShadow = false;
  });
}

// ---- Bake ----
function disposePerson(group) {
  group.traverse((c) => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) {
      if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
      else c.material.dispose();
    }
  });
}

function renderPass(look, opts, dyeMode) {
  const canvas = document.createElement('canvas');
  const W = TILE * DIRS;
  const H = TILE * POSES.length;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const savedShadows = renderer.shadowMap.enabled;
  const savedTone = renderer.toneMapping;
  if (dyeMode) {
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.NoToneMapping;
    ground.visible = false;
    hemi.visible = false;
    sun.visible = false;
    fill.visible = false;
    const ambient = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambient);
    scene.userData._dyeAmbient = ambient;
  }

  for (let p = 0; p < POSES.length; p++) {
    const poseOpts = { ...opts, pose: POSES[p] };
    const person = makePerson(poseOpts);
    if (dyeMode) applyDyeMask(person, opts);
    scene.add(person);

    for (let d = 0; d < DIRS; d++) {
      person.rotation.y = d * (Math.PI / 4);
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, d * TILE, p * TILE);
    }

    scene.remove(person);
    disposePerson(person);
  }

  if (dyeMode) {
    renderer.shadowMap.enabled = savedShadows;
    renderer.toneMapping = savedTone;
    ground.visible = true;
    hemi.visible = true;
    sun.visible = true;
    fill.visible = true;
    if (scene.userData._dyeAmbient) {
      scene.remove(scene.userData._dyeAmbient);
      scene.userData._dyeAmbient.dispose();
      delete scene.userData._dyeAmbient;
    }
  }

  return canvas;
}

function drawGridOverlay(overlayCanvas, W, H) {
  overlayCanvas.width = W;
  overlayCanvas.height = H;
  const ctx = overlayCanvas.getContext('2d');
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;

  for (let d = 0; d <= DIRS; d++) {
    const x = d * TILE + 0.5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let p = 0; p <= POSES.length; p++) {
    const y = p * TILE + 0.5;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  for (let d = 0; d < DIRS; d++) {
    ctx.fillText(DIR_LABELS[d], d * TILE + TILE / 2, 14);
  }
  ctx.textAlign = 'left';
  for (let p = 0; p < POSES.length; p++) {
    ctx.fillText(POSES[p], 4, p * TILE + 24);
  }
}

function buildZoomRow(atlasCanvas) {
  const row = document.getElementById('zoom-row');
  row.innerHTML = '';
  const scale = 2;
  for (let d = 0; d < DIRS; d++) {
    const wrap = document.createElement('div');
    wrap.className = 'zoom-tile';
    const c = document.createElement('canvas');
    c.width = TILE;
    c.height = TILE;
    c.style.width = (TILE * scale) + 'px';
    c.style.height = (TILE * scale) + 'px';
    const ctx = c.getContext('2d');
    ctx.drawImage(atlasCanvas, d * TILE, 0, TILE, TILE, 0, 0, TILE, TILE);
    wrap.appendChild(c);
    const label = document.createElement('div');
    label.className = 'zoom-label';
    label.textContent = DIR_LABELS[d];
    wrap.appendChild(label);
    row.appendChild(wrap);
  }
}

function bake(look) {
  const opts = decodePerson(look);

  // Normal atlas
  const atlasData = renderPass(look, opts, false);
  const atlas = document.getElementById('atlas');
  atlas.width = atlasData.width;
  atlas.height = atlasData.height;
  atlas.getContext('2d').drawImage(atlasData, 0, 0);
  drawGridOverlay(document.getElementById('grid-overlay'), atlasData.width, atlasData.height);

  // Dye mask atlas
  const dyeData = renderPass(look, opts, true);
  const dyeAtlas = document.getElementById('dye-atlas');
  dyeAtlas.width = dyeData.width;
  dyeAtlas.height = dyeData.height;
  dyeAtlas.getContext('2d').drawImage(dyeData, 0, 0);
  drawGridOverlay(document.getElementById('dye-grid-overlay'), dyeData.width, dyeData.height);

  // Zoom tiles (stand row of normal atlas)
  buildZoomRow(atlasData);

  // Info
  document.getElementById('info-text').innerHTML =
    `<span class="tag">Atlas:</span> ${atlasData.width}×${atlasData.height}px ` +
    `<span class="tag">Tile:</span> ${TILE}px ` +
    `<span class="tag">Dirs:</span> ${DIRS} ` +
    `<span class="tag">Poses:</span> ${POSES.join(', ')} ` +
    `<span class="tag">Look:</span> ${look}`;

  // Store for download
  window._atlasCanvas = atlasData;
  window._dyeCanvas = dyeData;
  window._currentLook = look;
}

// ---- Controls ----
const input = document.getElementById('look-input');
const bakeBtn = document.getElementById('bake-btn');
const randomBtn = document.getElementById('random-btn');
const downloadBtn = document.getElementById('download-btn');

const params = new URLSearchParams(location.search);
const initSeed = params.get('seed') || '42';
const initLook = params.get('look') || generateLook('person', initSeed);
input.value = initLook;

bakeBtn.addEventListener('click', () => bake(input.value.trim()));
randomBtn.addEventListener('click', () => {
  const seed = Math.floor(Math.random() * 100000);
  const look = generateLook('person', seed);
  input.value = look;
  bake(look);
});
downloadBtn.addEventListener('click', () => {
  if (!window._atlasCanvas) return;
  for (const [suffix, canvas] of [['atlas', window._atlasCanvas], ['dye', window._dyeCanvas]]) {
    const a = document.createElement('a');
    a.download = `forge-person-${suffix}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }
});

input.addEventListener('keydown', (e) => { if (e.key === 'Enter') bake(input.value.trim()); });

// ---- Auto-bake on load ----
requestAnimationFrame(() => {
  bake(initLook);
  document.getElementById('loading').classList.add('done');
});
