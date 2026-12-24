// Contexto urbano do diorama: vizinhos, árvores, carros, pessoas, feira e mobiliário.
import * as THREE from 'three';
import { makeCanvas, toTexture, mulberry32 } from './kit-core.js';
import { buildNeighbors, PAD, BOT, BOT_BAY_W } from './kit-neighbors.js';
import { makeCar, makeVan, makeMotorbike } from './kit-vehicles.js';
import {
  makePerson, makeDog, makePigeon, makePalm, makeTree, makeBench, makeLampPost, makeBicycle,
} from './kit-people.js';

const SM = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });

function instanced(parent, geo, mat, list, shadow = true) {
  if (!list.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const d = new THREE.Object3D();
  list.forEach((it, i) => {
    d.position.set(it.p[0], it.p[1], it.p[2]);
    d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    const s = it.s ?? 1;
    d.scale.set((it.sx ?? 1) * s, (it.sy ?? 1) * s, (it.sz ?? 1) * s);
    d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = shadow; mesh.receiveShadow = shadow;
  parent.add(mesh); return mesh;
}

function box(parent, w, h, d, mat, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; parent.add(m); return m;
}

function tube(parent, a, b, r, mat) {
  const p1 = new THREE.Vector3(...a), p2 = new THREE.Vector3(...b);
  const d = new THREE.Vector3().subVectors(p2, p1), len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
  m.position.copy(p1).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  parent.add(m); return m;
}

function placeTree(parent, x, z, opts, pit = true) {
  const t = makeTree(opts);
  t.position.set(x, 0, z);
  parent.add(t);
  if (pit) {
    const soil = SM('#4d3c2c');
    box(parent, 1.15, 0.025, 1.15, soil, x, 0.014, z, { cast: false });
    const iron = SM('#3b4340', { metal: 0.4, rough: 0.6 });
    for (const [w, d, dx, dz] of [[1.22, 0.05, 0, -0.6], [1.22, 0.05, 0, 0.6], [0.05, 1.22, -0.6, 0], [0.05, 1.22, 0.6, 0]]) {
      box(parent, w, 0.05, d, iron, x + dx, 0.03, z + dz, { cast: false });
    }
  }
  return t;
}

function makeChalkboardTexture() {
  const W = 384, H = 560, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#8a5c36'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1f2c27'; ctx.fillRect(18, 18, W - 36, H - 36);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g; ctx.fillRect(18, 18, W - 36, H - 36);
  const rnd = mulberry32(19);
  for (let i = 0; i < 14; i++) {
    ctx.save(); ctx.globalAlpha = 0.05 + rnd() * 0.05; ctx.fillStyle = '#e9e2cf';
    ctx.beginPath(); ctx.ellipse(rnd() * W, rnd() * H, 30 + rnd() * 60, 10 + rnd() * 24, rnd() * 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#f2ead6';
  ctx.font = "700 34px 'DejaVu Sans', Arial, sans-serif";
  ctx.fillText('OFERTA', W / 2, 92); ctx.fillText('DO DIA', W / 2, 132);
  ctx.strokeStyle = 'rgba(242,234,214,0.7)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(64, 152); ctx.bezierCurveTo(150, 162, 240, 142, 320, 152); ctx.stroke();
  ctx.font = "800 46px 'DejaVu Sans', Arial, sans-serif";
  ctx.fillText('MANGA', W / 2, 216);
  ctx.font = "700 40px 'DejaVu Sans', Arial, sans-serif"; ctx.fillStyle = '#f2c14e';
  ctx.fillText('R$ 4,99/kg', W / 2, 268);
  ctx.fillStyle = '#f2ead6';
  ctx.font = "800 40px 'DejaVu Sans', Arial, sans-serif";
  ctx.fillText('MELANCIA', W / 2, 340);
  ctx.font = "700 36px 'DejaVu Sans', Arial, sans-serif"; ctx.fillStyle = '#f2c14e';
  ctx.fillText('R$ 12,90', W / 2, 386);
  // desenhinhos a giz: manga e fatia de melancia
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.ellipse(104, 448, 40, 24, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d95f3a'; ctx.beginPath(); ctx.ellipse(112, 442, 12, 8, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c9a58'; ctx.beginPath(); ctx.moveTo(232, 470); ctx.quadraticCurveTo(296, 420, 340, 430); ctx.quadraticCurveTo(304, 486, 232, 470); ctx.fill();
  ctx.fillStyle = '#e0505c'; ctx.beginPath(); ctx.moveTo(244, 466); ctx.quadraticCurveTo(294, 430, 328, 434); ctx.quadraticCurveTo(300, 472, 244, 466); ctx.fill();
  ctx.fillStyle = '#f2ead6';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(268 + i * 11, 452 - i * 3.4, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = "700 26px 'DejaVu Sans', Arial, sans-serif";
  ctx.fillText('PÃO QUENTE ÀS 18h', W / 2, 528);
  return toTexture(c, { name: 'chalkboard' });
}

// ---------- CRATES + FRUTAS ----------
const FRUITS = {
  laranja: { color: '#f08a22', r: 0.062, top: 0.305, cols: 4, rows: 3 },
  manga: { color: '#eda12c', r: 0.07, top: 0.31, cols: 3, rows: 3 },
  tomate: { color: '#d63a2e', r: 0.058, top: 0.3, cols: 4, rows: 3 },
  melao: { color: '#cfd96c', r: 0.078, top: 0.31, cols: 3, rows: 2 },
  batata: { color: '#b68b56', r: 0.056, top: 0.28, cols: 4, rows: 3 },
  couve: { color: '#3f7a3f', r: 0.085, top: 0.31, cols: 3, rows: 2, blobs: true },
  banana: { color: '#f2cd3a', r: 0.052, top: 0.29, cols: 4, rows: 3, elongated: true },
  melancia: { color: '#3f7a3a', r: 0.2 },
};

function addCrates(parent, crateMat, items, buckets) {
  const crates = new THREE.Group();
  const crateGeo = new THREE.BoxGeometry(0.64, 0.34, 0.44);
  for (const it of items) {
    const m = new THREE.Mesh(crateGeo, crateMat);
    m.position.set(it.x, it.y, it.z); m.rotation.y = it.ry || 0;
    m.castShadow = true; m.receiveShadow = true; crates.add(m);
    const def = FRUITS[it.kind];
    if (!def || !it.fill) continue;
    const b = buckets[it.kind] || (buckets[it.kind] = []);
    const cos = Math.cos(it.ry || 0), sin = Math.sin(it.ry || 0);
    const rnd = mulberry32(Math.round(it.x * 97 + it.z * 31 + it.y * 53) + 7);
    for (let r = 0; r < def.rows; r++) for (let c = 0; c < def.cols; c++) {
      const lx = (c - (def.cols - 1) / 2) * (0.58 / def.cols) + (rnd() - 0.5) * 0.02;
      const lz = (r - (def.rows - 1) / 2) * (0.36 / def.rows) + (rnd() - 0.5) * 0.02;
      const wz = lx * sin + lz * cos, wx = lx * cos - lz * sin;
      const mound = 1 - Math.abs(c - (def.cols - 1) / 2) / def.cols * 0.6;
      b.push({
        p: [it.x + wx, it.y + 0.17 + def.r * mound * 0.9 + (rnd() - 0.5) * 0.012, it.z + wz],
        ry: rnd() * Math.PI, rz: def.elongated ? (rnd() - 0.5) * 0.4 : 0,
        sx: def.elongated ? 1.7 : 1, sy: def.elongated ? 0.55 : 1, sz: def.elongated ? 0.5 : 1, s: def.r,
      });
    }
  }
  parent.add(crates);
}

function addPineapples(parent, list) {
  // corpo + coroa
  const bodyMat = SM('#b58a3c', { rough: 0.85 }), crownMat = SM('#4f8045', { rough: 0.85 });
  const bodies = [], crowns = [];
  for (const it of list) {
    const cos = Math.cos(it.ry || 0), sin = Math.sin(it.ry || 0);
    for (let i = 0; i < 4; i++) {
      const lx = (i % 2 - 0.5) * 0.26, lz = (Math.floor(i / 2) - 0.5) * 0.14;
      const wx = lx * cos - lz * sin, wz = lx * sin + lz * cos;
      bodies.push({ p: [it.x + wx, it.y + 0.38, it.z + wz], sx: 0.07, sy: 0.2, sz: 0.07, s: 1 });
      crowns.push({ p: [it.x + wx, it.y + 0.52, it.z + wz], s: 1 });
    }
  }
  instanced(parent, new THREE.CylinderGeometry(1, 1, 1, 9), bodyMat, bodies);
  instanced(parent, new THREE.ConeGeometry(0.055, 0.15, 6), crownMat, crowns, false);
}

function addCardboardBoxes(parent, list) {
  const tan = SM('#c09a66', { rough: 0.9 }), tape = SM('#d9c9a4', { rough: 0.7 });
  for (const b of list) {
    box(parent, b.w, b.h, b.d, tan, b.x, b.h / 2 + (b.y || 0), b.z, { ry: b.ry || 0 });
    box(parent, b.w + 0.01, 0.025, 0.09, tape, b.x, b.h / 2 + (b.y || 0) + b.h / 2 - 0.01, b.z, { ry: b.ry || 0, cast: false });
  }
}

// ---------- cenário ----------
export function buildContext(T) {
  const g = new THREE.Group(); g.name = 'context';

  // vizinhos (padaria + edifício coral com boteco)
  g.add(buildNeighbors(T));

  // ---- árvores e palmeiras ----
  placeTree(g, -13.5, -3.5, { height: 4.3, spread: 1.45, seed: 11 });
  placeTree(g, 44.85, -3.55, { height: 4.2, spread: 1.35, seed: 12 });
  placeTree(g, 4.6, -18.35, { height: 5.0, spread: 1.85, seed: 21, lush: 1.05 });
  placeTree(g, 22.5, -18.4, { height: 5.3, spread: 2.0, seed: 22 });
  placeTree(g, 39.6, -18.3, { height: 4.6, spread: 1.7, seed: 23 });
  placeTree(g, 60.4, -18.4, { height: 5.1, spread: 1.9, seed: 24 });
  // quintal atrás da padaria
  placeTree(g, -8.8, 17.4, { height: 9.6, spread: 2.7, seed: 31, lush: 1.22 }, false);
  placeTree(g, -1.8, 18.6, { height: 7.4, spread: 2.2, seed: 32 }, false);
  // fundo do beco / quintal do coral
  placeTree(g, 49.2, 19.2, { height: 8.6, spread: 2.5, seed: 33 }, false);
  placeTree(g, 66.8, 19.6, { height: 7.0, spread: 2.1, seed: 34 }, false);
  // palmeiras no beco lateral
  {
    const p1 = makePalm(8.4, 3); p1.position.set(49.55, 0, 2.35); g.add(p1);
    const p2 = makePalm(6.2, 8); p2.position.set(47.3, 0, 6.0); g.add(p2);
    const p3 = makePalm(7.0, 14); p3.position.set(68.4, 0, 17.8); g.add(p3);
    for (const p of [p1, p2]) {
      const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.03, 16), SM('#4d3c2c'));
      pit.position.set(p.position.x, 0.016, p.position.z); pit.receiveShadow = true; g.add(pit);
    }
  }
  // muro do quintal atrás da padaria
  {
    const wallM = SM('#e7b28c', { rough: 0.92 }), cap = SM('#f3e7d0', { rough: 0.85 });
    box(g, PAD.w, 2.3, 0.22, wallM, PAD.x0 + PAD.w / 2, 1.15, 14.25);
    box(g, PAD.w + 0.08, 0.12, 0.34, cap, PAD.x0 + PAD.w / 2, 2.36, 14.25);
    // portão de ferro
    box(g, 1.5, 1.9, 0.08, SM('#2f4a42', { metal: 0.4, rough: 0.5 }), PAD.x0 + 10.6, 0.95, 14.12);
  }
  // muro/portão no fundo do beco (entre herói e coral)
  {
    const wallM = SM('#a9d2c0', { rough: 0.92 });
    box(g, 7.2, 2.4, 0.25, wallM, 48.7, 1.2, 16.65);
    box(g, 7.3, 0.13, 0.38, SM('#f1e7d2'), 48.7, 2.46, 16.65);
    box(g, 2.4, 2.0, 0.1, SM('#26473f', { metal: 0.4, rough: 0.55 }), 49.2, 1.0, 16.48);
    // lixeiras e entulho junto ao portão
    box(g, 0.62, 0.9, 0.62, SM('#3f7a6c', { rough: 0.6 }), 46.2, 0.45, 15.6, { ry: 0.2 });
    box(g, 0.66, 0.08, 0.66, SM('#28564c', { rough: 0.6 }), 46.2, 0.94, 15.6, { ry: 0.2 });
    box(g, 0.58, 0.78, 0.6, SM('#386a8a', { rough: 0.6 }), 47.0, 0.39, 15.65, { ry: -0.15 });
  }

  // ---- mobiliário urbano ----
  const lamps = [
    [-11.2, -3.85, 0], [16.4, -3.85, 0], [39.2, -3.85, 0],
    [14.0, -16.6, Math.PI], [56.4, -16.6, Math.PI],
  ];
  for (const [x, z, ry] of lamps) {
    const l = makeLampPost(); l.position.set(x, 0, z); l.rotation.y = ry; g.add(l);
  }
  // banco + lixeira na calçada oposta
  {
    const bench = makeBench(); bench.position.set(24.3, 0, -17.9); g.add(bench);
    const bin = new THREE.Group();
    box(bin, 0.5, 0.72, 0.5, SM('#3f6259', { rough: 0.6 }), 0, 0.36, 0);
    box(bin, 0.56, 0.08, 0.56, SM('#284a42', { rough: 0.6 }), 0, 0.76, 0);
    box(bin, 0.38, 0.05, 0.38, SM('#161c1b'), 0, 0.8, 0, { cast: false });
    bin.position.set(25.55, 0, -17.95); g.add(bin);
  }
  // lixeiras na calçada da frente (perto da entrada / corredor)
  for (const [x, z, col] of [[10.6, -0.62, '#3f6259'], [45.6, -1.0, '#386a8a'], [46.35, -1.05, '#3f6259']]) {
    box(g, 0.5, 0.72, 0.5, SM(col, { rough: 0.6 }), x, 0.36, z);
    box(g, 0.56, 0.08, 0.56, SM('#284a42', { rough: 0.6 }), x, 0.76, z);
  }

  // ---- placas de rua na esquina (R. Barata Ribeiro) ----
  {
    const poleM = SM('#3b4a46', { metal: 0.4, rough: 0.55 });
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 3.1, 8), poleM);
    p.position.set(46.0, 1.55, -3.75); p.castShadow = true; g.add(p);
    const tex = (() => {
      const c = makeCanvas(512, 128), ctx = c.getContext('2d');
      ctx.fillStyle = '#f2efe4'; ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#1a4a48'; ctx.lineWidth = 8; ctx.strokeRect(7, 7, 498, 114);
      ctx.fillStyle = '#173e3c'; ctx.font = "800 52px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'center';
      ctx.fillText('R. BARATA RIBEIRO', 256, 82);
      return toTexture(c, { name: 'street-sign' });
    })();
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide }));
    sign.position.set(46.0, 2.95, -3.75); sign.rotation.y = -0.35; g.add(sign);
    // placa azul pequena do CEP/numeração abaixo
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), SM('#1f4f7a', { rough: 0.6 }));
    num.position.set(46.0, 2.6, -3.79); num.rotation.y = Math.PI; g.add(num);
  }

  // ---- carros estacionados e no trânsito ----
  const carSpecs = [
    // calçada do herói (faixa de estacionamento z ≈ -5.22)
    { kind: 'hatch', color: '#ece8dc', x: 5.8, z: -5.24, ry: 0 },
    { kind: 'hatch', color: '#b73a31', x: 11.6, z: -5.2, ry: 0 },
    { kind: 'sedan', color: '#bcc2c6', x: 17.6, z: -5.22, ry: 0 },
    { kind: 'taxi', color: '#f2c02c', x: 25.9, z: -5.22, ry: 0 },
    { kind: 'suv', color: '#33566b', x: 40.7, z: -5.22, ry: 0 },
    // calçada oposta (z ≈ -15.2)
    { kind: 'sedan', color: '#2f5e7f', x: 8.0, z: -15.2, ry: Math.PI },
    { kind: 'hatch', color: '#d7d2c4', x: 37.8, z: -15.22, ry: Math.PI },
    { kind: 'hatch', color: '#c2683a', x: 56.8, z: -15.2, ry: Math.PI },
    { kind: 'suv', color: '#3d4247', x: 63.6, z: -15.22, ry: Math.PI },
    // trânsito
    { kind: 'hatch', color: '#3f7c6e', x: 43.2, z: -8.4, ry: 0 },
    { kind: 'sedan', color: '#dedad0', x: 10.6, z: -8.4, ry: 0 },
    { kind: 'taxi', color: '#f0bd28', x: 17.2, z: -12.15, ry: Math.PI },
    { kind: 'hatch', color: '#e9c7b4', x: 55.4, z: -12.15, ry: Math.PI },
  ];
  for (const cs of carSpecs) {
    const car = makeCar({ kind: cs.kind, color: cs.color });
    car.position.set(cs.x, -0.125, cs.z); car.rotation.y = cs.ry; g.add(car);
  }
  // van do Mercado Ondina estacionada do outro lado
  {
    const van = makeVan({ label: 'MERCADO ONDINA' });
    van.position.set(30.4, -0.125, -15.2); van.rotation.y = Math.PI; g.add(van);
  }
  // moto do entregador estacionada na frente
  {
    const moto = makeMotorbike({ boxColor: '#c73a30' });
    moto.position.set(37.0, -0.125, -5.12); moto.rotation.y = 0.35; g.add(moto);
  }

  // ---- bicicletas no beco ----
  {
    const outer = new THREE.Group(); outer.position.set(46.15, 0, 2.7); outer.rotation.z = 0.15;
    const b = makeBicycle('#2d7f9a', true); b.rotation.y = Math.PI / 2; outer.add(b); g.add(outer);
    const outer2 = new THREE.Group(); outer2.position.set(46.3, 0, 3.85); outer2.rotation.z = 0.13;
    const b2 = makeBicycle('#b84a35', false); b2.rotation.y = Math.PI / 2; outer2.add(b2); g.add(outer2);
  }

  // ---- feira do Mercado Ondina: caixotes, frutas, abacaxis, melancias ----
  const buckets = {};
  const cratesMat = new THREE.MeshStandardMaterial({ map: T.crate, roughness: 0.86 });
  const crateItems = [
    // pilha da vitrine 0/1
    { x: 1.25, y: 0.17, z: -1.38, kind: 'laranja', fill: true, ry: 0.03 },
    { x: 1.92, y: 0.17, z: -1.38, kind: 'manga', fill: true, ry: -0.02 },
    { x: 2.6, y: 0.17, z: -1.38, kind: 'tomate', fill: true, ry: 0.0 },
    { x: 1.45, y: 0.17, z: -0.94, kind: 'laranja', fill: true, ry: -0.03 },
    { x: 2.14, y: 0.17, z: -0.94, kind: 'banana', fill: true, ry: 0.02 },
    { x: 1.25, y: 0.51, z: -1.38, kind: 'manga', fill: true, ry: 0.05 },
    { x: 1.92, y: 0.51, z: -1.38, kind: 'laranja', fill: true, ry: -0.04 },
    { x: 1.6, y: 0.85, z: -1.38, kind: 'couve', fill: true, ry: 0.0 },
    // pilha da vitrine 1/2
    { x: 7.5, y: 0.17, z: -1.4, kind: 'melao', fill: true, ry: 0.02 },
    { x: 8.18, y: 0.17, z: -1.4, kind: 'batata', fill: true, ry: -0.02 },
    { x: 7.5, y: 0.51, z: -1.4, kind: 'batata', fill: true, ry: 0.04 },
    { x: 8.95, y: 0.17, z: -1.32, kind: 'couve', fill: true, ry: 0.08 },
    // caixote inclinado com melancias (encostado)
    { x: 9.95, y: 0.2, z: -1.5, kind: null, ry: 0.12, tilt: 0 },
  ];
  addCrates(g, cratesMat, crateItems, buckets);
  addPineapples(g, [
    { x: 7.5, y: 0.855, z: -1.4, ry: 0.05 },
    { x: 8.95, y: 0.345, z: -1.32, ry: 0.1 },
    { x: 2.55, y: 0.0, z: -1.55, ry: 0.0 },
  ]);
  for (const [kind, list] of Object.entries(buckets)) {
    const def = FRUITS[kind];
    const geo = def.blobs ? new THREE.IcosahedronGeometry(1, 1) : new THREE.SphereGeometry(1, 10, 8);
    instanced(g, geo, SM(def.color, { rough: 0.75 }), list);
  }
  // melancias inteiras no chão e meia-melancia
  {
    const wm = new THREE.Group();
    const green = SM('#3f7a3a', { rough: 0.6 });
    for (const [x, z, r] of [[9.9, -1.45, 0.21], [10.32, -1.36, 0.19], [10.05, -1.0, 0.2], [10.5, -1.1, 0.18]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), green);
      m.position.set(x, r, z); m.castShadow = true; g.add(m);
    }
    // caixa de feira inclinada (fundo de madeira) com melancias
    box(g, 0.72, 0.08, 0.5, SM('#a86a35', { rough: 0.8 }), 10.15, 0.04, -1.28, { ry: 0.15 });
  }
  addCardboardBoxes(g, [
    { x: 45.9, y: 0, z: 1.15, w: 0.6, h: 0.42, d: 0.46, ry: 0.1 },
    { x: 45.95, y: 0.42, z: 1.17, w: 0.5, h: 0.36, d: 0.4, ry: -0.12 },
    { x: 46.6, y: 0, z: 1.25, w: 0.56, h: 0.34, d: 0.44, ry: -0.2 },
    { x: 10.9, y: 0, z: -0.55, w: 0.52, h: 0.4, d: 0.42, ry: 0.18 },
  ]);

  // ---- lousa A-frame ----
  {
    const tex = makeChalkboardTexture();
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide });
    const grp = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.92), mat);
    p1.position.set(0, 0.47, 0.2); p1.rotation.x = -0.34; p1.castShadow = true; grp.add(p1);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.92), mat);
    p2.position.set(0, 0.47, -0.2); p2.rotation.x = 0.34; p2.rotation.y = Math.PI; p2.castShadow = true; grp.add(p2);
    // moldura de madeira
    const wood = SM('#7a5230', { rough: 0.8 });
    for (const s of [-1, 1]) {
      box(grp, 0.05, 0.98, 0.05, wood, s * 0.33, 0.49, 0.2, { rx: -0.34 });
      box(grp, 0.05, 0.98, 0.05, wood, s * 0.33, 0.49, -0.2, { rx: 0.34 });
    }
    grp.position.set(30.9, 0, -2.35); grp.rotation.y = 0.12; g.add(grp);
  }

  addStreetLife(g);
  return g;
}

// ---------- Pessoas, cachorro, pombos e pequenos detalhes ----------
function addStreetLife(g) {
  const rnd = mulberry32(77);
  const put = (o, x, z, ry = 0, y = 0) => {
    const p = makePerson(o);
    p.position.set(x, y, z); p.rotation.y = ry;
    g.add(p); return p;
  };
  const SW = 0;

  // 1) feirante de avental atrás dos caixotes
  put({ seed: 1, skin: '#7a4a2e', hair: '#171310', hairStyle: 'cap', capColor: '#2f6b4f',
    shirt: '#f0e6cc', pants: '#3a4038', apron: '#2f6b4f', shortSleeve: true, pose: 'stand', height: 0.98 }, 2.25, -0.42, Math.PI);

  // 2) freguesa escolhendo frutas (de costas/3-4 para a rua)
  put({ seed: 2, skin: '#d9a374', hair: '#3a2216', hairStyle: 'long',
    shirt: '#e27763', pants: '#efe6d2', shoes: '#b08a5a', pose: 'reach', height: 0.97,
    bag: { type: 'tote', color: '#d9c49a' } }, 3.5, -1.55, -0.65);

  // 3) saindo do mercado com sacola de papel (faixa 7 / entrada)
  put({ seed: 3, skin: '#c98a5e', hair: '#241a14', hairStyle: 'short', glasses: true,
    shirt: '#f2e8d0', pants: '#44566a', pose: 'walk', height: 1.0,
    bag: { type: 'paper', color: '#e9dfc8', accent: '#2f6b4f' } }, 32.75, -1.45, -Math.PI / 2 - 0.12);

  // 4) segunda pessoa saindo, olhando o celular
  put({ seed: 4, skin: '#8f5a3a', hair: '#12100e', hairStyle: 'bun',
    shirt: '#3f7c8a', pants: '#2e3a44', skirt: 'mid', skirtColor: '#3f7c8a', shortSleeve: true,
    pose: 'phone', phone: true, height: 0.95 }, 34.55, -2.05, Math.PI / 2 + 0.25);

  // 5) duas amigas conversando perto da vitrine
  put({ seed: 5, skin: '#e0ac82', hair: '#c9a15a', hairStyle: 'long',
    shirt: '#f2c14e', pants: '#6d7d8c', pose: 'talk', height: 0.96 }, 18.55, -1.25, 1.15);
  put({ seed: 6, skin: '#6f452b', hair: '#161210', hairStyle: 'bun',
    shirt: '#7a5c9c', pants: '#e9e1cf', skirt: 'long', skirtColor: '#7a5c9c', pose: 'talk', height: 0.93 }, 19.35, -1.42, -1.75);

  // 6) passeando com o caramelo
  const walker = put({ seed: 7, skin: '#d9a374', hair: '#2b211b', hairStyle: 'short',
    shirt: '#d8e4dc', pants: '#3d5a80', shoes: '#d9d2c2', pose: 'walk', height: 1.0,
    shortSleeve: true }, 13.6, -2.75, Math.PI / 2 - 0.06);
  const dog = makeDog(1.12);
  dog.position.set(15.55, 0, -2.62); dog.rotation.y = -0.08; g.add(dog);
  {
    const leash = SM('#8a3a2e', { rough: 0.8 });
    const p1 = new THREE.Vector3(13.6 + 0.32, 1.02, -2.75 + 0.1);
    const p2 = new THREE.Vector3(15.55 + 0.24, 0.56, -2.62);
    const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y -= 0.16;
    tube(g, [p1.x, p1.y, p1.z], [mid.x, mid.y, mid.z], 0.012, leash);
    tube(g, [mid.x, mid.y, mid.z], [p2.x, p2.y, p2.z], 0.012, leash);
  }

  // 7) idoso lendo no banco da calçada oposta
  const reader = put({ seed: 8, skin: '#e0ac82', hair: '#c8c2b6', hairStyle: 'bald',
    shirt: '#c9c2a8', pants: '#5c5346', shoes: '#3a3028', pose: 'sit', height: 0.92,
    glasses: true, beard: true }, 24.05, -17.86, 0, -0.32 * 0.92);
  {
    const paper = new THREE.Group();
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.44),
      SM('#efe9d8', { rough: 0.9, side: THREE.DoubleSide }));
    sheet.rotation.x = -1.05; sheet.position.set(0, 0.0, 0.1); paper.add(sheet);
    for (let i = 0; i < 5; i++) {
      const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.022), SM('#6a675c', { rough: 0.9, side: THREE.DoubleSide }));
      ln.rotation.x = -1.05; ln.position.set(0, 0.15 - i * 0.075, 0.1 + (0.15 - i * 0.075) * 0.6); paper.add(ln);
    }
    paper.position.set(0, -0.56, 0.04); paper.rotation.x = 0.25;
    reader.userData.arms[0].add(paper);
  }

  // 8) travessia na faixa de pedestres
  put({ seed: 9, skin: '#c98a5e', hair: '#2b211b', hairStyle: 'cap', capColor: '#b73a31',
    shirt: '#7aa0b8', pants: '#d9d2c0', pose: 'walk', height: 1.0,
    bag: { type: 'tote', color: '#3f6f63' } }, 47.75, -9.1, -0.03);
  put({ seed: 10, skin: '#8f5a3a', hair: '#12100e', hairStyle: 'short',
    shirt: '#f0c987', pants: '#3b4654', pose: 'walk', height: 0.99,
    bag: { type: 'backpack', color: '#9c3a35' } }, 49.55, -12.6, Math.PI + 0.05);

  // 9) casal passeando na calçada oposta
  put({ seed: 11, skin: '#e0ac82', hair: '#4a2f1f', hairStyle: 'long',
    shirt: '#e69a8a', pants: '#f2ead8', skirt: 'mid', skirtColor: '#f2ead8', pose: 'walk', height: 0.96 }, 30.6, -17.15, Math.PI / 2);
  put({ seed: 12, skin: '#6f452b', hair: '#161210', hairStyle: 'short',
    shirt: '#5d7f6a', pants: '#4b4338', pose: 'walk', height: 1.03 }, 31.3, -17.25, Math.PI / 2);

  // 10) criança com balão vermelho
  {
    const kid = put({ seed: 13, skin: '#d9a374', hair: '#1d1611', hairStyle: 'short',
      shirt: '#f2d24e', pants: '#3f7c8a', pose: 'carry', height: 1.0, kid: true }, 36.2, -17.2, -Math.PI / 2 + 0.1);
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14),
      SM('#d63a34', { rough: 0.22, metal: 0.05 }));
    balloon.position.set(36.42, 2.14, -17.18); balloon.scale.set(1, 1.18, 1); balloon.castShadow = true; g.add(balloon);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 8), SM('#b52c27', { rough: 0.3 }));
    knot.position.set(36.42, 1.83, -17.18); g.add(knot);
    tube(g, [36.42, 1.83, -17.18], [36.28, 1.08, -17.2], 0.007, SM('#f2ecdc'));
  }

  // 11) freguês na porta da padaria e outro espiando a vitrine
  put({ seed: 14, skin: '#e0ac82', hair: '#7a6a5c', hairStyle: 'short',
    shirt: '#9c6b8f', pants: '#3b4654', pose: 'walk', height: 0.94, shortSleeve: true,
    bag: { type: 'paper', color: '#e9dfc8', accent: '#7d2f24' } }, -9.2, -1.05, Math.PI + 0.15);
  put({ seed: 15, skin: '#a86a45', hair: '#12100e', hairStyle: 'long',
    shirt: '#f2e6c8', pants: '#5c7a4a', pose: 'reach', height: 0.97 }, -4.4, -1.25, 0.12);

  // 12) clientes na porta do Boteco Coral
  put({ seed: 16, skin: '#c98a5e', hair: '#2b211b', hairStyle: 'short', beard: true,
    shirt: '#f2e8d0', pants: '#4a3e30', pose: 'talk', height: 1.02 }, 56.4, -1.1, 1.25);
  put({ seed: 17, skin: '#8f5a3a', hair: '#0f0d0c', hairStyle: 'cap', capColor: '#e08a3c',
    shirt: '#2f6f8c', pants: '#2c3a3f', pose: 'talk', height: 0.95, shortSleeve: true }, 57.25, -1.32, -1.7);
  // 13) motoboy encostado, conferindo o celular
  put({ seed: 18, skin: '#8f5a3a', hair: '#12100e', hairStyle: 'helmet', helmetColor: '#d9d4c3',
    shirt: '#c73a30', pants: '#2c3138', pose: 'phone', phone: true, height: 1.0,
    shortSleeve: true }, 38.55, -3.25, -2.5);

  // 14) pedestre com mochila e senhora no celular
  put({ seed: 19, skin: '#d9a374', hair: '#2b211b', hairStyle: 'short',
    shirt: '#6a9a76', pants: '#59524a', pose: 'walk', height: 1.0, glasses: true,
    bag: { type: 'backpack', color: '#c9903a' } }, 27.4, -2.95, -Math.PI / 2 + 0.1);
  put({ seed: 20, skin: '#f0c6a0', hair: '#8d8a84', hairStyle: 'bun',
    shirt: '#a35d6e', pants: '#4c5560', pose: 'phone', phone: true, height: 0.92 }, 39.3, -1.3, Math.PI - 0.25);

  // ---- pombos ----
  const pig = [[12.4, -2.5, 0.5], [12.95, -2.25, 2.1], [12.7, -3.1, -1.2], [43.9, -1.75, 1.9],
    [44.35, -2.2, 0.2], [9.3, -17.55, 2.6], [9.85, -17.25, 0.9], [8.8, -17.3, -0.6],
    [3.0, -3.15, 1.0], [45.6, -16.9, 2.2]];
  for (const [x, z, ry] of pig) {
    const p = makePigeon(1.25); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p);
  }

  // ---- hidrante e telefone público na esquina ----
  {
    const red = SM('#b83a30', { rough: 0.55, metal: 0.2 });
    box(g, 0.26, 0.5, 0.26, red, 45.55, 0.25, -3.85);
    box(g, 0.34, 0.08, 0.34, red, 45.55, 0.52, -3.85);
    box(g, 0.44, 0.11, 0.13, red, 45.55, 0.33, -3.85);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), red); p.position.set(45.55, 0.59, -3.85); g.add(p);
  }
  // cones de obra / placa de "entrada" perto do beco? pequenos detalhes
  // fios de varal extras? não — ficam nas varandas 3D
  void rnd; void SW;
}
