// Laboratório de assets reproduzíveis: mostra o catálogo gerado por look string
// sob a câmera/luz/paleta canônicas (contrato de estilo v1.0).
import * as THREE from 'three';
import { STYLE, generateCatalog, decodePerson, decodeCar, decodeDog, decodePigeon } from './asset-spec.js';
import { makePerson, makeDog, makePigeon } from './kit-people.js';
import { makeCar } from './kit-vehicles.js';
import { makeCanvas, toTexture, addGrain, setMaxAniso } from './kit-core.js';
import { makeBackdropTexture } from './kit-props-textures.js';

const params = new URLSearchParams(location.search);
const rawSeed = params.get('seed');
let seed = rawSeed === null || rawSeed === '' ? 502 : Number(rawSeed);
if (!Number.isFinite(seed)) seed = 502;
seed = Math.trunc(seed) >>> 0;

const app = document.getElementById('app');
const tagsEl = document.createElement('div');
tagsEl.id = 'tags';
document.body.appendChild(tagsEl);

// ---------- Renderer / cena / luz (mesmo rig do diorama) ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);
setMaxAniso(renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = makeBackdropTexture();

const hemi = new THREE.HemisphereLight('#daebf5', '#c8a77e', 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d2', 2.55);
sun.position.set(-27, 42, -31); // mesma direção relativa do diorama (sol quente frente/esquerda/topo)
sun.target.position.set(0, 0, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -24; sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
sun.shadow.camera.near = 5; sun.shadow.camera.far = 160;
sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#bfd8ea', 0.42);
fill.position.set(22, 14, 12);
scene.add(fill);

// ---------- Base: bandeja de amostras alinhada à câmera ----------
function boxMats(sideMat, topMat) {
  return [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
}
function makeFloorTexture() {
  const c = makeCanvas(128, 128), ctx = c.getContext('2d');
  ctx.fillStyle = '#eadfcb'; ctx.fillRect(0, 0, 128, 128);
  addGrain(ctx, c, 17, 0.10, 'overlay');
  ctx.strokeStyle = 'rgba(118,98,68,0.20)'; ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(126, 2); ctx.stroke();
  return toTexture(c, { repeat: true, name: 'lab-floor' });
}

const STAGE_W = 19.8, STAGE_D = 17.0, STAGE_T = 0.34;
const stage = new THREE.Group();
const stageAngle = THREE.MathUtils.degToRad(135);
stage.rotation.y = stageAngle; // alinha a bandeja aos eixos da câmera (largura = screen-right)
const floorTex = makeFloorTexture();
floorTex.repeat.set(STAGE_W, STAGE_D);
const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 });
const sideMat = new THREE.MeshStandardMaterial({ color: '#bca486', roughness: 0.88 });
const slab = new THREE.Mesh(new THREE.BoxGeometry(STAGE_W, STAGE_T, STAGE_D), boxMats(sideMat, floorMat));
slab.position.y = -STAGE_T / 2;
slab.castShadow = false; slab.receiveShadow = true;
stage.add(slab);
scene.add(stage);

// ---------- Câmera ortográfica Habbo 30° / azimute 45° ----------
const EL = THREE.MathUtils.degToRad(STYLE.camera.elevation);
const AZ = THREE.MathUtils.degToRad(STYLE.camera.azimuth);
const viewDir = new THREE.Vector3(Math.cos(EL) * Math.cos(AZ), Math.sin(EL), -Math.cos(EL) * Math.sin(AZ)).normalize();
const lookM = new THREE.Matrix4().lookAt(viewDir, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0));
const camRight = new THREE.Vector3().setFromMatrixColumn(lookM, 0);
const camUp = new THREE.Vector3().setFromMatrixColumn(lookM, 1);
const groundRight = new THREE.Vector3(camRight.x, 0, camRight.z).normalize();
const groundForward = new THREE.Vector3(-Math.cos(AZ), 0, Math.sin(AZ)); // afasta-se da câmera = sobe na tela

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 800);
const cam = { center: new THREE.Vector3(), baseH: 12 };
const ASPECT = () => window.innerWidth / window.innerHeight;

function applyCamera() {
  const a = ASPECT();
  const H = cam.baseH;
  camera.left = -H * a / 2; camera.right = H * a / 2;
  camera.top = H / 2; camera.bottom = -H / 2;
  camera.position.copy(cam.center).addScaledVector(viewDir, 180);
  camera.lookAt(cam.center);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

function fitCamera(points) {
  let minR = Infinity, maxR = -Infinity, minU = Infinity, maxU = -Infinity;
  for (const p of points) {
    const r = p.dot(camRight), u = p.dot(camUp);
    minR = Math.min(minR, r); maxR = Math.max(maxR, r);
    minU = Math.min(minU, u); maxU = Math.max(maxU, u);
  }
  const midR = (minR + maxR) / 2, midU = (minU + maxU) / 2;
  cam.center.copy(camRight).multiplyScalar(midR).addScaledVector(camUp, midU);
  // respiro para o título no canto superior esquerdo / barra inferior
  cam.center.addScaledVector(camUp, 0.42);
  const a = ASPECT();
  cam.baseH = Math.max(maxU - minU, (maxR - minR) / a) * 1.10;
  applyCamera();
}

// ---------- Montagem do catálogo ----------
const ROWS = {
  person: { depth: 6.5, cols: null, spacing: 1.30, top: 1.85, tagDy: 8 },
  car: { depth: 0.2, cols: null, spacing: 4.9, top: 1.95, tagDy: 13 },
  dog: { depth: -6.25, cols: [-3.4, -1.85, -0.3, 1.25], top: 0.75, tagDy: 8 },
  pigeon: { depth: -6.25, cols: [2.65, 3.35], top: 0.30, tagDy: 5 },
};
const KIND_LABEL = { person: 'PESSOA', car: 'CARRO', dog: 'CÃO', pigeon: 'POMBO' };
const KIND_PREFIX = { person: 'p1', car: 'car1', dog: 'dog1', pigeon: 'pig1' };

let itemGroup = new THREE.Group();
scene.add(itemGroup);
let current = [];
let currentCatalog = null;
let lastFitPoints = null;

function spotOnGround(col, depth, y = 0) {
  return new THREE.Vector3()
    .addScaledVector(groundRight, col)
    .addScaledVector(groundForward, depth)
    .setY(y);
}

function buildAsset(kind, look, index) {
  if (kind === 'person') {
    const o = decodePerson(look);
    const g = makePerson(o);
    g.rotation.y = Math.PI; // frente voltada para a câmera (-z); câmera em (+x,-z) vê 3/4
    return g;
  }
  if (kind === 'car') {
    const o = decodeCar(look);
    const g = makeCar(o);
    g.rotation.y = -0.10; // leve 3/4, faróis e lateral legíveis
    return g;
  }
  if (kind === 'dog') {
    const o = decodeDog(look);
    return makeDog(o.scale, o);
  }
  const o = decodePigeon(look);
  return makePigeon(o.scale, o);
}

function buildCatalog(seedValue) {
  // limpa grupo e tags
  itemGroup.removeFromParent();
  itemGroup = new THREE.Group();
  scene.add(itemGroup);
  tagsEl.innerHTML = '';
  current = [];

  const catalog = generateCatalog(seedValue);
  currentCatalog = catalog;

  // posições por kind
  const byKind = {};
  for (const it of catalog.items) (byKind[it.kind] ||= []).push(it);
  for (const [kind, list] of Object.entries(byKind)) {
    const R = ROWS[kind];
    const cols = R.cols || list.map((_, i) => (i - (list.length - 1) / 2) * R.spacing);
    list.forEach((it, i) => {
      const obj = buildAsset(kind, it.look, i);
      const pos = spotOnGround(cols[i], R.depth, 0);
      obj.position.copy(pos);
      itemGroup.add(obj);

      const tag = document.createElement('div');
      tag.className = `tag ${kind}`;
      tag.textContent = `${KIND_PREFIX[kind]} ${it.id}`;
      tag.title = it.look;
      tagsEl.appendChild(tag);

      current.push({ kind, it, obj, pos, top: R.top, tag, tagDy: R.tagDy + (kind === 'pigeon' && i === 1 ? 15 : 0) });
    });
  }

  // bbox: cantos da bandeja + topos dos assets
  const pts = [];
  const hw = STAGE_W / 2, hd = STAGE_D / 2;
  for (const sr of [-1, 1]) for (const sf of [-1, 1]) for (const y of [-STAGE_T, 0]) {
    pts.push(new THREE.Vector3().addScaledVector(groundRight, sr * hw).addScaledVector(groundForward, sf * hd).setY(y));
  }
  for (const c of current) {
    pts.push(c.pos.clone().setY(c.top));
    pts.push(c.pos.clone().setY(-0.28));
  }
  lastFitPoints = pts;
  fitCamera(pts);

  // UI
  document.getElementById('seedBox').textContent = String(seedValue);
  document.getElementById('summary').textContent =
    `seed ${seedValue} · 10 pessoas · 4 carros · 4 cães · 2 pombos`;
  document.getElementById('manifestMeta').textContent =
    `${catalog.items.length} assets · manifest 0x${catalog.manifest} · style ${STYLE.version}`;
  document.getElementById('manifestHash').textContent =
    `manifest FNV-1a: 0x${catalog.manifest} · lookVersion ${catalog.lookVersion} · ${catalog.items.length} assets`;
  const rows = catalog.items.map((it) =>
    `<div class="row"><span class="kind">${KIND_LABEL[it.kind]}</span><span class="lk"><code>${it.look}</code></span><span class="id">${it.id}</span></div>`).join('');
  document.getElementById('manifestRows').innerHTML = rows;

  positionLabels();
  renderNow();
}

function positionLabels() {
  const v = new THREE.Vector3();
  for (const c of current) {
    if (!c.tag) continue;
    v.copy(c.pos).setY(0).project(camera);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight + c.tagDy;
    c.tag.style.left = `${x.toFixed(1)}px`;
    c.tag.style.top = `${y.toFixed(1)}px`;
  }
}

// ---------- Render ----------
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const pr = Math.min(2, Math.max(1, Number(params.get('pr') || 1.75)));
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  // refaz o fit para o novo aspecto
  if (lastFitPoints) {
    fitCamera(lastFitPoints);
    positionLabels();
    renderNow();
  }
}
function renderNow() {
  renderer.render(scene, camera);
  window.__ASSET_LAB_READY__ = true;
  document.getElementById('loading').classList.add('hide');
}

// ---------- Interação / HUD ----------
function setSeed(next) {
  seed = Math.trunc(next) >>> 0;
  try { history.replaceState(null, '', `?seed=${seed}${params.get('manifest') ? '&manifest=1' : ''}`); } catch (_) {}
  buildCatalog(seed);
  positionLabels();
}
document.getElementById('prevSeed').addEventListener('click', () => setSeed((seed + 0xffffffff) >>> 0));
document.getElementById('nextSeed').addEventListener('click', () => setSeed(seed + 1));
const manifestEl = document.getElementById('manifest');
const manifestBtn = document.getElementById('manifestBtn');
if (params.get('manifest') === '1') { manifestEl.classList.add('open'); manifestBtn.classList.add('active'); }
manifestBtn.addEventListener('click', () => {
  const open = manifestEl.classList.toggle('open');
  manifestBtn.classList.toggle('active', open);
});

window.addEventListener('resize', () => resize());

// primeira montagem síncrona (headless screenshots)
resize();
buildCatalog(seed);
renderNow();
requestAnimationFrame(() => { positionLabels(); renderNow(); });
