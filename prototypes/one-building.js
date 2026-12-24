// Cena "um prédio, estética tiny-realista HD" — Mercado Ondina, Copacabana.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BUILDING as B, PAL, setMaxAniso } from './kit-core.js';
import { makeHeroFrontTexture, makeHeroSideTexture } from './kit-hero-textures.js';
import {
  GROUND, makeSidewalkTexture, makeRoadTexture, makeRoofDeckTexture, makeRoofTileTexture,
  makeAwningTexture, makeValanceTexture, makePlaqueTexture, makeBaseStrataTexture,
  makeACGrilleTexture, makeBackdropTexture, makeCrateTexture,
} from './kit-props-textures.js';
import { makePadariaTexture, makeBotecoTexture, makeBotecoSideTexture, makePadariaSideTexture } from './kit-neighbors.js';
import { buildHero } from './kit-hero-3d.js';
import { buildContext } from './kit-context.js';

const params = new URLSearchParams(location.search);
const app = document.getElementById('app');

// ---------- Renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);
setMaxAniso(renderer.capabilities.getMaxAnisotropy());

// ---------- Scene ----------
const scene = new THREE.Scene();
scene.background = makeBackdropTexture();

// ---------- Luzes: sol quente da tarde + céu suave ----------
const hemi = new THREE.HemisphereLight('#daebf5', '#c8a77e', 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d2', 2.55);
sun.position.set(-38, 105, -70);
sun.target.position.set(26, 8, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.camera.left = -72; sun.shadow.camera.right = 72;
sun.shadow.camera.top = 72; sun.shadow.camera.bottom = -72;
sun.shadow.camera.near = 20; sun.shadow.camera.far = 260;
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.035;
sun.shadow.radius = 2.2;
scene.add(sun, sun.target);
// luz de preenchimento fria vinda do lado sombreado (rebote do céu)
const fill = new THREE.DirectionalLight('#bfd8ea', 0.42);
fill.position.set(70, 40, 30);
scene.add(fill);

// ---------- Texturas do kit ----------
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

// ---------- Diorama: base, calçadas, asfalto ----------
function boxMats(sideMat, topMat) {
  return [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]; // px,nx,py,ny,pz,nz
}
const groundGroup = new THREE.Group();
scene.add(groundGroup);
const curbMat = new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.92 });
const XW = GROUND.X1 - GROUND.X0;
const XC = (GROUND.X0 + GROUND.X1) / 2;

// Base do corte (estrato) — de y=-2.6 até y=-0.13
{
  const baseGeo = new THREE.BoxGeometry(XW, 2.47, GROUND.BACK_Z1 - GROUND.OPP_Z0);
  const map = T.strata.clone(); map.needsUpdate = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(5, 1);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
  const base = new THREE.Mesh(baseGeo, mat);
  base.position.set(XC, -2.6 + 2.47 / 2, (GROUND.BACK_Z1 + GROUND.OPP_Z0) / 2);
  base.receiveShadow = true; groundGroup.add(base);
  // placa no corte frontal
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 11.6 * 260 / 1400),
    new THREE.MeshStandardMaterial({ map: T.plaque, roughness: 0.55, metalness: 0.1 }));
  plaque.position.set(25.5, -1.42, GROUND.OPP_Z0 - 0.012);
  plaque.rotation.y = Math.PI;
  groundGroup.add(plaque);
}

// Faixas de calçada (topo em y=0)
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
sidewalkSlab(GROUND.X0, GROUND.X1, GROUND.FRONT_Z0, GROUND.FRONT_Z1);   // calçada da frente
sidewalkSlab(GROUND.X0, GROUND.X1, 0, GROUND.BACK_Z1);                  // fundo / lateral / quintal
sidewalkSlab(GROUND.X0, GROUND.X1, GROUND.OPP_Z0, GROUND.OPP_Z1);       // calçada oposta

// Asfalto
{
  const road = new THREE.Mesh(new THREE.PlaneGeometry(XW, GROUND.ROAD_Z1 - GROUND.ROAD_Z0),
    new THREE.MeshStandardMaterial({ map: T.road, roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(XC, -0.125, (GROUND.ROAD_Z0 + GROUND.ROAD_Z1) / 2);
  road.receiveShadow = true; groundGroup.add(road);
}
// guias de pedra ao longo do asfalto (friso claro na borda da calçada)
for (const z of [GROUND.FRONT_Z0, GROUND.OPP_Z1]) {
  const curb = new THREE.Mesh(new THREE.BoxGeometry(XW, 0.05, 0.28), curbMat);
  curb.position.set(XC, 0.025, z + (z === GROUND.FRONT_Z0 ? 0.14 : -0.14));
  curb.receiveShadow = true; groundGroup.add(curb);
}

// ---------- Herói + contexto urbano ----------
scene.add(buildHero(T));
scene.add(buildContext(T));

// ---------- Câmeras fixas (diagonal Habbo / Stardew / Aérea) ----------
const ASPECT = () => window.innerWidth / window.innerHeight;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 800);
const PRESETS = {
  habbo:   { elev: 30, az: 45, margin: 1.02 },
  stardew: { elev: 48, az: 45, margin: 1.03 },
  aerial:  { elev: 56, az: 40, margin: 1.02 },
};
const cam = { preset: params.get('cam') || 'habbo', zoom: 1, panR: 0, panU: 0,
  dir: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(),
  baseH: 80, center: new THREE.Vector3() };
const worldBox = new THREE.Box3(
  new THREE.Vector3(GROUND.X0, -2.6, GROUND.OPP_Z0),
  new THREE.Vector3(GROUND.X1, 38.4, GROUND.BACK_Z1),
);

function setupPreset(name) {
  const P = PRESETS[name] || PRESETS.habbo;
  cam.preset = name in PRESETS ? name : 'habbo';
  cam.zoom = 1; cam.panR = 0; cam.panU = 0;
  const E = THREE.MathUtils.degToRad(P.elev), A = THREE.MathUtils.degToRad(P.az);
  cam.dir.set(Math.cos(E) * Math.cos(A), Math.sin(E), -Math.cos(E) * Math.sin(A)).normalize();
  // base ortonormal da câmera
  const look = new THREE.Matrix4().lookAt(cam.dir, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0));
  cam.right.setFromMatrixColumn(look, 0);
  cam.up.setFromMatrixColumn(look, 1);
  // projeta os cantos do diorama para achar centro e tamanho
  let minR = Infinity, maxR = -Infinity, minU = Infinity, maxU = -Infinity;
  const v = new THREE.Vector3();
  for (const x of [worldBox.min.x, worldBox.max.x])
    for (const y of [worldBox.min.y, worldBox.max.y])
      for (const z of [worldBox.min.z, worldBox.max.z]) {
        v.set(x, y, z);
        const r = v.dot(cam.right), u = v.dot(cam.up);
        minR = Math.min(minR, r); maxR = Math.max(maxR, r);
        minU = Math.min(minU, u); maxU = Math.max(maxU, u);
      }
  cam.center.copy(cam.right).multiplyScalar((minR + maxR) / 2)
    .addScaledVector(cam.up, (minU + maxU) / 2);
  const a = ASPECT();
  const H = Math.max((maxU - minU), (maxR - minR) / a) * P.margin;
  cam.baseH = H;
  applyCamera();
  document.querySelectorAll('#bar button[data-preset]').forEach((b) =>
    b.classList.toggle('active', b.dataset.preset === cam.preset));
}
function applyCamera() {
  const a = ASPECT();
  const H = cam.baseH;
  const target = cam.center.clone()
    .addScaledVector(cam.right, cam.panR)
    .addScaledVector(cam.up, cam.panU);
  camera.left = -H * a / 2; camera.right = H * a / 2;
  camera.top = H / 2; camera.bottom = -H / 2;
  camera.zoom = cam.zoom;
  camera.position.copy(target).addScaledVector(cam.dir, 180);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
}

// ---------- Pós-processamento: tilt-shift + gradação de cor ----------
const TiltShader = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new THREE.Vector2(1, 1) },
    focus: { value: 0.52 }, band: { value: 0.19 }, blurPx: { value: 3.4 }, tiltOn: { value: 1.0 },
    saturation: { value: 1.10 }, contrast: { value: 1.045 }, vignette: { value: 0.20 }, warm: { value: 1.0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    uniform float focus, band, blurPx, tiltOn, saturation, contrast, vignette, warm;
    varying vec2 vUv;
    void main() {
      float d = abs(vUv.y - focus);
      float b = smoothstep(band, 0.52, d) * tiltOn;
      vec3 col = vec3(0.0); float wsum = 0.0;
      for (int i = -4; i <= 4; i++) {
        float fi = float(i);
        float w = exp(-fi * fi * 0.18);
        vec2 off = vec2(0.22, 1.0) * (b * blurPx * fi / 4.0) / resolution;
        col += texture2D(tDiffuse, vUv + off).rgb * w;
        wsum += w;
      }
      col /= wsum;
      // gradação quente / levemente saturada (espaço linear antes do OutputPass)
      col *= mix(vec3(1.0), vec3(1.025, 1.0, 0.965), warm);
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(lum), col, saturation);
      col = (col - 0.18) * contrast + 0.18;
      vec2 q = vUv - 0.5;
      float vig = 1.0 - vignette * smoothstep(0.32, 0.92, length(q * vec2(1.18, 1.0)));
      col *= vig;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};
let pixelRatio = Math.min(2, Math.max(1, Number(params.get('pr') || 2)));
if (params.get('pr')) pixelRatio = Number(params.get('pr'));
const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const tiltPass = new ShaderPass(TiltShader);
tiltPass.uniforms.tiltOn.value = params.get('tilt') === '0' ? 0 : 1;
composer.addPass(tiltPass);
composer.addPass(new OutputPass());

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  tiltPass.uniforms.resolution.value.set(w * pixelRatio, h * pixelRatio);
  // refit suave preservando preset/zoom/pan
  const tilt = tiltPass.uniforms.tiltOn.value;
  const keep = { preset: cam.preset, zoom: cam.zoom, panR: cam.panR, panU: cam.panU };
  setupPreset(keep.preset);
  cam.zoom = keep.zoom; cam.panR = keep.panR; cam.panU = keep.panU;
  applyCamera();
  tiltPass.uniforms.tiltOn.value = tilt;
}
let renderQueued = false;
function renderNow() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    composer.render();
  });
}
function renderSync() {
  composer.render();
}

resize();
if (params.get('tilt') === '0') tiltPass.uniforms.tiltOn.value = 0;
setupPreset(cam.preset);
function applyUrlFraming() {
  if (params.get('focus') === 'building') {
    const d = new THREE.Vector3(23, 17, 8).sub(cam.center);
    cam.panR = d.dot(cam.right); cam.panU = d.dot(cam.up);
  }
  if (params.get('zoom')) cam.zoom = Number(params.get('zoom')) || 1;
  if (params.get('at')) {
    const [ax, ay, az] = params.get('at').split(',').map(Number);
    const d = new THREE.Vector3(ax, ay, az).sub(cam.center);
    cam.panR = d.dot(cam.right); cam.panU = d.dot(cam.up);
  }
  applyCamera();
}
applyUrlFraming();

// ---------- Interação: arrastar (pan) + scroll (zoom) ----------
let dragging = false, lastX = 0, lastY = 0;
const el = renderer.domElement;
el.addEventListener('pointerdown', (e) => {
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  el.classList.add('dragging'); el.setPointerCapture(e.pointerId);
});
el.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  const worldPerPx = cam.baseH / (window.innerHeight * cam.zoom);
  cam.panR -= dx * worldPerPx;
  cam.panU += dy * worldPerPx;
  applyCamera(); renderNow();
});
const endDrag = (e) => { dragging = false; el.classList.remove('dragging'); try { el.releasePointerCapture(e.pointerId); } catch (_) {} };
el.addEventListener('pointerup', endDrag); el.addEventListener('pointercancel', endDrag);
el.addEventListener('wheel', (e) => {
  e.preventDefault();
  cam.zoom = THREE.MathUtils.clamp(cam.zoom * Math.exp(-e.deltaY * 0.0011), 0.65, 3.6);
  applyCamera(); renderNow();
}, { passive: false });
window.addEventListener('resize', () => { resize(); renderNow(); });
window.addEventListener('keydown', (e) => {
  if (e.key === '1') { setupPreset('habbo'); renderNow(); }
  if (e.key === '2') { setupPreset('stardew'); renderNow(); }
  if (e.key === '3') { setupPreset('aerial'); renderNow(); }
});

// ---------- UI ----------
document.querySelectorAll('#bar button[data-preset]').forEach((b) =>
  b.addEventListener('click', () => { setupPreset(b.dataset.preset); renderNow(); }));
const tiltBtn = document.getElementById('tiltBtn');
function syncTiltBtn() {
  const on = tiltPass.uniforms.tiltOn.value > 0.5;
  tiltBtn.classList.toggle('active', on); tiltBtn.classList.toggle('off', !on);
}
tiltBtn.addEventListener('click', () => {
  tiltPass.uniforms.tiltOn.value = tiltPass.uniforms.tiltOn.value > 0.5 ? 0 : 1;
  syncTiltBtn(); renderNow();
});
syncTiltBtn();
const hdBtn = document.getElementById('hdBtn');
function syncHdBtn() { hdBtn.classList.toggle('active', pixelRatio >= 1.9); hdBtn.classList.toggle('off', pixelRatio < 1.9); }
hdBtn.addEventListener('click', () => {
  pixelRatio = pixelRatio >= 1.9 ? 1 : 2;
  resize(); renderNow();
});
syncHdBtn();

// primeira renderização (síncrona pra screenshot/headless)
resize();
applyUrlFraming();
renderSync();
requestAnimationFrame(() => {
  document.getElementById('loading').classList.add('hide');
  renderNow();
});
window.__SCENE_READY__ = true;
