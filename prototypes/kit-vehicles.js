// Veículos do diorama: carros compactos, táxi, van de entrega e moto — geometria própria.
import * as THREE from 'three';
import { makeCanvas, toTexture } from './kit-core.js';

const MAT = {
  glass: new THREE.MeshStandardMaterial({ color: '#26343c', roughness: 0.12, metalness: 0.55 }),
  tire: new THREE.MeshStandardMaterial({ color: '#1c1e20', roughness: 0.95 }),
  hub: new THREE.MeshStandardMaterial({ color: '#b9bdbe', roughness: 0.4, metalness: 0.6 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#cfd3d4', roughness: 0.25, metalness: 0.8 }),
  dark: new THREE.MeshStandardMaterial({ color: '#252a2c', roughness: 0.7 }),
  head: new THREE.MeshStandardMaterial({ color: '#fbf6e2', roughness: 0.3, emissive: '#fff0c0', emissiveIntensity: 0.25 }),
  tail: new THREE.MeshStandardMaterial({ color: '#b8231f', roughness: 0.35, emissive: '#7a0f0c', emissiveIntensity: 0.3 }),
  plate: new THREE.MeshStandardMaterial({ color: '#e9e8e2', roughness: 0.6 }),
  board: new THREE.MeshStandardMaterial({ color: '#2a2d2f', roughness: 0.8 }),
  skin: new THREE.MeshStandardMaterial({ color: '#b8794f', roughness: 0.8 }),
  helmet: new THREE.MeshStandardMaterial({ color: '#d9d4c3', roughness: 0.35 }),
};

// Caixa com topo afunilado (dá silhueta de carroceria)
export function taperBox(w, h, d, topX = 0.82, topZ = 0.86) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) { pos.setX(i, pos.getX(i) * topX); pos.setZ(i, pos.getZ(i) * topZ); }
  }
  g.computeVertexNormals();
  return g;
}

function mesh(parent, geo, mat, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true;
  parent.add(m); return m;
}

function wheel(parent, r, width, x, z, side) {
  const t = mesh(parent, new THREE.CylinderGeometry(r, r, width, 18), MAT.tire, x, r, z, { rx: Math.PI / 2 });
  mesh(parent, new THREE.CylinderGeometry(r * 0.58, r * 0.58, width + 0.02, 14), MAT.hub, x, r, z, { rx: Math.PI / 2, cast: false });
  mesh(parent, new THREE.CylinderGeometry(r * 0.2, r * 0.2, width + 0.035, 10), MAT.dark, x, r, z, { rx: Math.PI / 2, cast: false });
  return t;
}

const KINDS = {
  hatch: { L: 3.86, W: 1.66, bodyH: 0.58, cabL: 2.25, cabH: 0.56, cabX: -0.28, r: 0.3, roofSign: false },
  sedan: { L: 4.46, W: 1.74, bodyH: 0.6, cabL: 2.25, cabH: 0.55, cabX: -0.18, r: 0.31, roofSign: false },
  taxi: { L: 4.46, W: 1.74, bodyH: 0.6, cabL: 2.25, cabH: 0.55, cabX: -0.18, r: 0.31, roofSign: true },
  suv: { L: 4.28, W: 1.82, bodyH: 0.76, cabL: 2.5, cabH: 0.6, cabX: -0.22, r: 0.36, roofSign: false },
};

// Carro virado para +x (frente em +x). Use rotation.y para variar.
export function makeCar({ kind = 'hatch', color = '#e9e5da', stripe = null } = {}) {
  const K = KINDS[kind] || KINDS.hatch;
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.25 });
  const bodyD = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.78), roughness: 0.5, metalness: 0.2 });
  const { L, W, bodyH, cabL, cabH, cabX, r } = K;
  const yB = r + 0.02, bodyTop = yB + bodyH;
  // carroceria
  mesh(g, taperBox(L, bodyH, W, 0.985, 0.95), bodyMat, 0, yB + bodyH / 2, 0);
  // parte de baixo escura
  mesh(g, new THREE.BoxGeometry(L - 0.18, 0.16, W - 0.08), MAT.dark, 0, yB + 0.02, 0, { cast: false });
  // capô e porta-malas
  mesh(g, new THREE.BoxGeometry(0.95, 0.07, W - 0.22), bodyMat, L / 2 - 0.52, bodyTop + 0.01, 0);
  mesh(g, new THREE.BoxGeometry(kind === 'sedan' || kind === 'taxi' ? 0.95 : 0.42, 0.07, W - 0.22), bodyMat, -L / 2 + (kind === 'sedan' || kind === 'taxi' ? 0.52 : 0.25), bodyTop + 0.01, 0);
  // cabine de vidro + teto
  const yC = bodyTop + cabH / 2;
  mesh(g, taperBox(cabL, cabH, W - 0.13, 0.74, 0.8), MAT.glass, cabX, yC, 0);
  const roofW = (W - 0.13) * 0.8, roofL = cabL * 0.74;
  mesh(g, new THREE.BoxGeometry(roofL + 0.06, 0.075, roofW + 0.08), bodyMat, cabX, bodyTop + cabH + 0.025, 0);
  // pilares aparentes
  const pW = 0.07, pH = cabH + 0.02;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mesh(g, new THREE.BoxGeometry(pW, pH, 0.075), bodyMat, cabX + sx * cabL * 0.365, yC, sz * (W - 0.13) * 0.435, { rz: sx * 0.34 });
  }
  for (const sz of [-1, 1]) {
    mesh(g, new THREE.BoxGeometry(0.055, pH - 0.08, 0.06), bodyMat, cabX - 0.06, yC - 0.02, sz * (W - 0.13) * 0.46, { cast: false });
  }
  // para-choques
  mesh(g, new THREE.BoxGeometry(0.16, 0.2, W - 0.04), bodyD, L / 2 - 0.03, yB + 0.14, 0);
  mesh(g, new THREE.BoxGeometry(0.16, 0.2, W - 0.04), bodyD, -L / 2 + 0.03, yB + 0.14, 0);
  // faróis, lanternas, placas
  for (const sz of [-1, 1]) {
    mesh(g, new THREE.BoxGeometry(0.05, 0.13, 0.34), MAT.head, L / 2 - 0.005, yB + bodyH * 0.62, sz * (W / 2 - 0.3), { cast: false });
    mesh(g, new THREE.BoxGeometry(0.05, 0.14, 0.28), MAT.tail, -L / 2 + 0.005, yB + bodyH * 0.64, sz * (W / 2 - 0.28), { cast: false });
    // retrovisores
    mesh(g, new THREE.BoxGeometry(0.12, 0.1, 0.16), bodyD, cabX + cabL * 0.34, bodyTop + 0.12, sz * (W / 2 + 0.03));
  }
  mesh(g, new THREE.BoxGeometry(0.022, 0.1, 0.42), MAT.plate, L / 2 + 0.012, yB + 0.13, 0, { cast: false });
  mesh(g, new THREE.BoxGeometry(0.022, 0.1, 0.42), MAT.plate, -L / 2 - 0.012, yB + 0.26, 0, { cast: false });
  // faixa lateral opcional (táxi / frota)
  if (stripe) {
    const sm = new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.45 });
    for (const sz of [-1, 1]) mesh(g, new THREE.BoxGeometry(L - 0.5, 0.09, 0.02), sm, 0, yB + bodyH * 0.52, sz * (W / 2 + 0.004), { cast: false });
  }
  if (K.roofSign) {
    mesh(g, new THREE.BoxGeometry(0.42, 0.15, 0.2), MAT.head, cabX + 0.05, bodyTop + cabH + 0.14, 0);
    mesh(g, new THREE.BoxGeometry(0.46, 0.035, 0.24), MAT.board, cabX + 0.05, bodyTop + cabH + 0.22, 0, { cast: false });
  }
  // rodas
  const axleF = L / 2 - 0.78, axleR = -L / 2 + 0.76;
  for (const ax of [axleF, axleR]) for (const sz of [-1, 1]) wheel(g, r, 0.2, ax, sz * (W / 2 - 0.085), sz);
  g.userData = { L, W, h: bodyTop + cabH + 0.08 };
  return g;
}

function decalTexture(text, bg = '#f1ead8', fg = '#0f4a40') {
  const c = makeCanvas(512, 96), ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = fg; ctx.font = "900 54px 'DejaVu Sans', Arial, sans-serif";
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 52);
  return toTexture(c, { name: 'van-decal' });
}

// Van de entrega (Kombi estilizada) virada para +x
export function makeVan({ color = '#f2ede0', lower = '#2f7a6c', label = 'MERCADO ONDINA' } = {}) {
  const g = new THREE.Group();
  const L = 4.34, W = 1.76;
  const upperMat = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.12 });
  const lowerMat = new THREE.MeshStandardMaterial({ color: lower, roughness: 0.42, metalness: 0.15 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f6f2e8', roughness: 0.5 });
  // base inferior (saia verde do mercado)
  mesh(g, taperBox(L, 0.52, W, 0.97, 0.96), lowerMat, 0, 0.56, 0);
  // corpo alto creme, levemente arredondado
  mesh(g, taperBox(L - 0.06, 1.08, W - 0.02, 0.93, 0.9), upperMat, 0, 1.34, 0);
  // frente arredondada (capô curto) e teto
  mesh(g, taperBox(0.62, 0.62, W - 0.1, 0.8, 0.86), upperMat, L / 2 - 0.28, 1.1, 0);
  mesh(g, new THREE.BoxGeometry(L - 0.8, 0.1, W - 0.34), whiteMat, -0.05, 1.9, 0);
  // faixa branca no meio
  for (const sz of [-1, 1]) mesh(g, new THREE.BoxGeometry(L - 0.3, 0.2, 0.02), whiteMat, 0, 1.02, sz * (W / 2 + 0.004), { cast: false });
  // janelas: para-brisa, laterais (fileira), traseira
  const gx = L / 2 - 0.03;
  mesh(g, taperBox(0.05, 0.62, W - 0.42, 1, 0.88), MAT.glass, gx + 0.02, 1.44, 0, { rz: 0.12, cast: false });
  for (const sz of [-1, 1]) {
    for (const wx of [1.05, 0.35, -0.35, -1.05]) {
      mesh(g, new THREE.BoxGeometry(0.62, 0.46, 0.02), MAT.glass, wx, 1.46, sz * (W / 2 - 0.035), { cast: false });
    }
    // decalque do letreiro
    const dec = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.43),
      new THREE.MeshStandardMaterial({ map: decalTexture(label), roughness: 0.6 }));
    dec.position.set(-0.05, 0.88, sz * (W / 2 + 0.02));
    dec.rotation.y = sz > 0 ? 0 : Math.PI;
    g.add(dec);
  }
  mesh(g, new THREE.BoxGeometry(0.05, 0.46, W - 0.6), MAT.glass, -L / 2 + 0.02, 1.48, 0, { cast: false });
  // para-choques cromados e faróis
  mesh(g, new THREE.BoxGeometry(0.14, 0.17, W + 0.02), MAT.chrome, L / 2 - 0.02, 0.44, 0);
  mesh(g, new THREE.BoxGeometry(0.14, 0.17, W + 0.02), MAT.chrome, -L / 2 + 0.02, 0.44, 0);
  for (const sz of [-1, 1]) {
    mesh(g, new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), MAT.head, L / 2 - 0.02, 0.82, sz * 0.55, { rz: Math.PI / 2, cast: false });
    mesh(g, new THREE.BoxGeometry(0.05, 0.16, 0.2), MAT.tail, -L / 2 + 0.01, 0.8, sz * 0.62, { cast: false });
  }
  // bagageiro no teto com caixotes
  const rackMat = new THREE.MeshStandardMaterial({ color: '#7a5632', roughness: 0.85 });
  mesh(g, new THREE.BoxGeometry(2.2, 0.05, 1.2), MAT.dark, -0.3, 1.98, 0);
  mesh(g, new THREE.BoxGeometry(0.64, 0.36, 0.46), rackMat, 0.45, 2.19, -0.3);
  mesh(g, new THREE.BoxGeometry(0.64, 0.36, 0.46), rackMat, 0.45, 2.19, 0.26);
  mesh(g, new THREE.BoxGeometry(0.64, 0.36, 0.46), rackMat, -0.35, 2.19, 0.0);
  for (const ax of [L / 2 - 0.82, -L / 2 + 0.8]) for (const sz of [-1, 1]) wheel(g, 0.33, 0.21, ax, sz * (W / 2 - 0.08), sz);
  return g;
}

// Motoneta com baú de entregador (virada para +x)
export function makeMotorbike({ boxColor = '#c73a30' } = {}) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: '#2f6f8c', roughness: 0.4, metalness: 0.3 });
  for (const x of [0.68, -0.68]) {
    mesh(g, new THREE.CylinderGeometry(0.31, 0.31, 0.1, 18), MAT.tire, x, 0.31, 0, { rx: Math.PI / 2 });
    mesh(g, new THREE.CylinderGeometry(0.16, 0.16, 0.11, 12), MAT.hub, x, 0.31, 0, { rx: Math.PI / 2, cast: false });
  }
  // chassi, tanque, banco, rabeta
  mesh(g, new THREE.BoxGeometry(1.15, 0.14, 0.16), MAT.dark, 0.0, 0.56, 0);
  mesh(g, taperBox(0.5, 0.28, 0.32, 0.8, 0.8), body, 0.26, 0.82, 0);
  mesh(g, new THREE.BoxGeometry(0.56, 0.1, 0.3), MAT.tire, -0.26, 0.88, 0);
  mesh(g, new THREE.BoxGeometry(0.5, 0.06, 0.28), body, -0.6, 0.92, 0);
  // garfo, guidão, farol
  for (const sz of [-1, 1]) mesh(g, new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), MAT.chrome, 0.64, 0.68, sz * 0.09, { rz: -0.3 });
  mesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.66, 8), MAT.chrome, 0.52, 1.06, 0, { rx: Math.PI / 2 });
  for (const sz of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.05, 0.05, 0.12), MAT.tire, 0.52, 1.06, sz * 0.3);
  mesh(g, new THREE.CylinderGeometry(0.1, 0.09, 0.1, 14), MAT.head, 0.74, 0.98, 0, { rz: Math.PI / 2, cast: false });
  // escapamento
  mesh(g, new THREE.CylinderGeometry(0.045, 0.055, 0.72, 10), MAT.chrome, -0.45, 0.45, -0.2, { rz: 1.35 + Math.PI / 2 - 1.35 + 0.12 });
  // baú do delivery
  mesh(g, new THREE.BoxGeometry(0.5, 0.5, 0.48), new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.55 }), -0.72, 1.2, 0);
  mesh(g, new THREE.BoxGeometry(0.52, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: '#f4ead4', roughness: 0.6 }), -0.72, 1.24, 0, { cast: false });
  mesh(g, new THREE.BoxGeometry(0.54, 0.07, 0.52), MAT.board, -0.72, 1.47, 0, { cast: false });
  // cavalete
  mesh(g, new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), MAT.dark, -0.1, 0.2, 0.22, { rx: 0.5, rz: 0.35 });
  return g;
}

// Capacete simples para o entregador (usado pelas pessoas)
export function makeHelmet(color = '#d9d4c3') {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.158, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), m);
  dome.position.y = 0.02; g.add(dome);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.05), MAT.glass);
  visor.position.set(0, 0.02, 0.135); g.add(visor);
  return g;
}
