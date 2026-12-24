// City block — fundação visual na decisão Three.js (2026-12-24, ver docs/RENDERING.md §6).
// Reaproveita o mesmo ambiente de one-building.js (Mercado Ondina + vizinhos + rua) e
// acrescenta um personagem controlável de kit-people.js, provando: câmera ortográfica,
// escala, luz compartilhada (kit-lighting.js), oclusão real do motor 3D e movimento.
import * as THREE from 'three';
import { setMaxAniso } from './kit-core.js';
import { makeHeroFrontTexture, makeHeroSideTexture } from './kit-hero-textures.js';
import {
  GROUND, makeSidewalkTexture, makeRoadTexture, makeRoofDeckTexture, makeRoofTileTexture,
  makeAwningTexture, makeValanceTexture, makePlaqueTexture, makeBaseStrataTexture,
  makeACGrilleTexture, makeBackdropTexture, makeCrateTexture,
} from './kit-props-textures.js';
import { makePadariaTexture, makeBotecoTexture, makeBotecoSideTexture, makePadariaSideTexture } from './kit-neighbors.js';
import { buildHero } from './kit-hero-3d.js';
import { buildContext } from './kit-context.js';
import { makePerson } from './kit-people.js';
import { decodePerson, generateLook, STYLE } from './asset-spec.js';
import { applyStyleRenderer, addStyleLighting } from './kit-lighting.js';

const app = document.getElementById('app');

// ---------- Renderer (mesmo rig de one-building.js) ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
applyStyleRenderer(renderer);
app.appendChild(renderer.domElement);
setMaxAniso(renderer.capabilities.getMaxAnisotropy());

// ---------- Scene ----------
const scene = new THREE.Scene();
scene.background = makeBackdropTexture();

addStyleLighting(scene, {
  sunPosition: new THREE.Vector3(-38, 105, -70),
  sunTarget: new THREE.Vector3(26, 8, 6),
  fillPosition: new THREE.Vector3(70, 40, 30),
  shadowMapSize: 4096,
  shadowFrustum: 72,
  shadowNear: 20, shadowFar: 260,
  shadowBias: -0.00035, shadowNormalBias: 0.035, shadowRadius: 2.2,
});

// ---------- Texturas do kit (mesmo quarteirão de one-building.js) ----------
const T = {
  front: makeHeroFrontTexture().texture,
  side: makeHeroSideTexture().texture,
  roofDeck: makeRoofDeckTexture(),
  tiles: makeRoofTileTexture(),
  awning: makeAwningTexture(),
  valance: makeValanceTexture(),
  acGrille: makeACGrilleTexture(),
  sidewalk: makeSidewalkTexture(),
  road: makeRoadTexture(),
  plaque: makePlaqueTexture(),
  strata: makeBaseStrataTexture(),
  crate: makeCrateTexture(),
  padaria: makePadariaTexture(),
  boteco: makeBotecoTexture(),
  padariaSide: makePadariaSideTexture(),
  botecoSide: makeBotecoSideTexture(),
  awningTeal: makeAwningTexture('#f2e3c4', '#2c8d80'),
  valanceTeal: makeValanceTexture('#f2e3c4', '#2c8d80'),
};

// ---------- Diorama: base, calçadas, asfalto (idêntico a one-building.js) ----------
function boxMats(sideMat, topMat) {
  return [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
}
const groundGroup = new THREE.Group();
scene.add(groundGroup);
const curbMat = new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.92 });
const XW = GROUND.X1 - GROUND.X0;
const XC = (GROUND.X0 + GROUND.X1) / 2;

{
  const baseGeo = new THREE.BoxGeometry(XW, 2.47, GROUND.BACK_Z1 - GROUND.OPP_Z0);
  const map = T.strata.clone(); map.needsUpdate = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(5, 1);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
  const base = new THREE.Mesh(baseGeo, mat);
  base.position.set(XC, -2.6 + 2.47 / 2, (GROUND.BACK_Z1 + GROUND.OPP_Z0) / 2);
  base.receiveShadow = true; groundGroup.add(base);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 11.6 * 260 / 1400),
    new THREE.MeshStandardMaterial({ map: T.plaque, roughness: 0.55, metalness: 0.1 }));
  plaque.position.set(25.5, -1.42, GROUND.OPP_Z0 - 0.012);
  plaque.rotation.y = Math.PI;
  groundGroup.add(plaque);
}
function sidewalkSlab(x0, x1, z0, z1) {
  const w = x1 - x0, d = z1 - z0;
  const map = T.sidewalk.clone(); map.needsUpdate = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(w / 4.0, d / 4.0);
  const top = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.13, d), boxMats(curbMat, top));
  m.position.set((x0 + x1) / 2, -0.065, (z0 + z1) / 2);
  m.receiveShadow = true; m.castShadow = false;
  groundGroup.add(m); return m;
}
sidewalkSlab(GROUND.X0, GROUND.X1, GROUND.FRONT_Z0, GROUND.FRONT_Z1);
sidewalkSlab(GROUND.X0, GROUND.X1, 0, GROUND.BACK_Z1);
sidewalkSlab(GROUND.X0, GROUND.X1, GROUND.OPP_Z0, GROUND.OPP_Z1);
{
  const road = new THREE.Mesh(new THREE.PlaneGeometry(XW, GROUND.ROAD_Z1 - GROUND.ROAD_Z0),
    new THREE.MeshStandardMaterial({ map: T.road, roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(XC, -0.125, (GROUND.ROAD_Z0 + GROUND.ROAD_Z1) / 2);
  road.receiveShadow = true; groundGroup.add(road);
}
for (const z of [GROUND.FRONT_Z0, GROUND.OPP_Z1]) {
  const curb = new THREE.Mesh(new THREE.BoxGeometry(XW, 0.05, 0.28), curbMat);
  curb.position.set(XC, 0.025, z + (z === GROUND.FRONT_Z0 ? 0.14 : -0.14));
  curb.receiveShadow = true; groundGroup.add(curb);
}

// ---------- Herói + contexto urbano (idêntico a one-building.js) ----------
scene.add(buildHero(T));
scene.add(buildContext(T));

// ---------- Personagem do sistema (kit-people.js + look string reproduzível) ----------
const PERSON_SEED = new URLSearchParams(location.search).get('seed') || '502:person:0';
const personLook = generateLook('person', PERSON_SEED);
const personOpts = decodePerson(personLook);
document.getElementById('look-label').textContent = personLook;

let personMesh = null;
let currentPose = 'stand';
function rebuildPerson(pose) {
  const prevRotationY = personMesh ? personMesh.rotation.y : Math.PI;
  const prevPos = personMesh ? personMesh.position.clone() : new THREE.Vector3(GROUND.X0 + 14, 0, GROUND.ROAD_Z0 + 2.2);
  if (personMesh) {
    scene.remove(personMesh);
    personMesh.traverse((c) => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach((m) => m.dispose());
    });
  }
  personMesh = makePerson({ ...personOpts, pose });
  personMesh.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  personMesh.position.copy(prevPos);
  personMesh.rotation.y = prevRotationY;
  currentPose = pose;
  scene.add(personMesh);
}
rebuildPerson('stand');

// ---------- Câmera ortográfica fixa (STYLE.camera: 30° elevação, 45° azimute) ----------
const ASPECT = () => window.innerWidth / window.innerHeight;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 800);
const camDir = new THREE.Vector3();
const camRight = new THREE.Vector3();
const camUp = new THREE.Vector3();
const camCenter = new THREE.Vector3();
let camBaseH = 80;
let camZoom = 1;
const worldBox = new THREE.Box3(
  new THREE.Vector3(GROUND.X0, -2.6, GROUND.OPP_Z0),
  new THREE.Vector3(GROUND.X1, 38.4, GROUND.BACK_Z1),
);
function fitCamera() {
  const E = THREE.MathUtils.degToRad(STYLE.camera.elevation);
  const A = THREE.MathUtils.degToRad(STYLE.camera.azimuth);
  camDir.set(Math.cos(E) * Math.cos(A), Math.sin(E), -Math.cos(E) * Math.sin(A)).normalize();
  const look = new THREE.Matrix4().lookAt(camDir, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0));
  camRight.setFromMatrixColumn(look, 0);
  camUp.setFromMatrixColumn(look, 1);
  let minR = Infinity, maxR = -Infinity, minU = Infinity, maxU = -Infinity;
  const v = new THREE.Vector3();
  for (const x of [worldBox.min.x, worldBox.max.x])
    for (const y of [worldBox.min.y, worldBox.max.y])
      for (const z of [worldBox.min.z, worldBox.max.z]) {
        v.set(x, y, z);
        const r = v.dot(camRight), u = v.dot(camUp);
        minR = Math.min(minR, r); maxR = Math.max(maxR, r);
        minU = Math.min(minU, u); maxU = Math.max(maxU, u);
      }
  camCenter.copy(camRight).multiplyScalar((minR + maxR) / 2).addScaledVector(camUp, (minU + maxU) / 2);
  const a = ASPECT();
  camBaseH = Math.max((maxU - minU), (maxR - minR) / a) * 1.02;
  applyCamera();
}
function applyCamera() {
  const a = ASPECT();
  const H = camBaseH / camZoom;
  camera.left = -H * a / 2; camera.right = H * a / 2;
  camera.top = H / 2; camera.bottom = -H / 2;
  camera.position.copy(camCenter).addScaledVector(camDir, 180);
  camera.lookAt(camCenter);
  camera.updateProjectionMatrix();
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(w, h);
  fitCamera();
}
window.addEventListener('resize', resize);
resize();

// ---------- Movimento (eixos do mundo, WASD/setas) ----------
const keys = new Set();
window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
const SPEED = 3.2; // m/s — sem evidência de playtest, valor arbitrário de demo
const BOUNDS = {
  x0: GROUND.X0 + 3, x1: GROUND.X1 - 3,
  z0: GROUND.OPP_Z0 + 1.5, z1: -1.5, // calçada oposta até a borda do prédio (evita atravessar a loja)
};

let lastT = performance.now();
let frames = 0, fpsAccum = 0, lastFpsUpdate = lastT;
const fpsEl = document.getElementById('fps');

function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;

  let dx = 0, dz = 0;
  if (keys.has('w') || keys.has('arrowup')) dz -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dz += 1;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  const moving = dx !== 0 || dz !== 0;

  if (moving) {
    const len = Math.hypot(dx, dz);
    dx /= len; dz /= len;
    const targetRotation = Math.atan2(dx, dz);
    personMesh.position.x = THREE.MathUtils.clamp(personMesh.position.x + dx * SPEED * dt, BOUNDS.x0, BOUNDS.x1);
    personMesh.position.z = THREE.MathUtils.clamp(personMesh.position.z + dz * SPEED * dt, BOUNDS.z0, BOUNDS.z1);
    personMesh.rotation.y = targetRotation;
    if (currentPose !== 'walk') rebuildPerson('walk');
  } else if (currentPose !== 'stand') {
    rebuildPerson('stand');
  }

  renderer.render(scene, camera);

  frames++; fpsAccum += dt;
  if (now - lastFpsUpdate > 500) {
    fpsEl.textContent = `${Math.round(frames / fpsAccum)} fps (1 personagem, headless/local — não é benchmark de carga)`;
    frames = 0; fpsAccum = 0; lastFpsUpdate = now;
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

requestAnimationFrame(() => document.getElementById('loading').classList.add('hide'));
window.__SCENE_READY__ = true;
// Hook de inspeção/teste (não é API de produção): permite zoom e simulação de teclas
// a partir de headless/Playwright sem precisar de eventos sintéticos de input real.
window.__DEBUG__ = {
  setZoom(mult) { camZoom = mult; applyCamera(); },
  pressKey(k, down) { if (down) keys.add(k); else keys.delete(k); },
  personPosition: () => personMesh.position.clone(),
  focusOn(worldPos, zoom = 6) {
    camZoom = zoom;
    const v = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z);
    camCenter.copy(camRight).multiplyScalar(v.dot(camRight)).addScaledVector(camUp, v.dot(camUp));
    applyCamera();
  },
};
