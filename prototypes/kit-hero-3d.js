// Construtor 3D do edifício-herói (Mercado Ondina) — geometria própria sobre medidas reais.
import * as THREE from 'three';
import { BUILDING as B, PAL, mulberry32 } from './kit-core.js';
import {
  FRONT_BALCONY_BAYS, FRONT_WINDOW_BAYS, FRONT_AC, SIDE_BALCONY_BAYS, SIDE_WINDOW_BAYS, SIDE_AC,
} from './kit-hero-textures.js';

const M = {
  trim: new THREE.MeshStandardMaterial({ color: PAL.trim, roughness: 0.82 }),
  wall: new THREE.MeshStandardMaterial({ color: '#e6cda2', roughness: 0.92 }),
  slab: new THREE.MeshStandardMaterial({ color: '#efe6d4', roughness: 0.88 }),
  metal: new THREE.MeshStandardMaterial({ color: '#d7d1c4', roughness: 0.42, metalness: 0.35 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: '#59635f', roughness: 0.5, metalness: 0.4 }),
  roofDeck: new THREE.MeshStandardMaterial({ color: '#c4b6a2', roughness: 0.95 }),
  terracotta: new THREE.MeshStandardMaterial({ color: PAL.terracotta, roughness: 0.92 }),
  waterTank: new THREE.MeshStandardMaterial({ color: '#2f7fa3', roughness: 0.42, metalness: 0.05 }),
  steelTank: new THREE.MeshStandardMaterial({ color: '#b9c0c3', roughness: 0.35, metalness: 0.65 }),
  pot: new THREE.MeshStandardMaterial({ color: '#b25a3f', roughness: 0.9 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#3f7a48', roughness: 0.85 }),
  leaf2: new THREE.MeshStandardMaterial({ color: '#5c9460', roughness: 0.85 }),
};

// ---------- helpers de geometria ----------
export function quadFacadeFront(w, h, mat) {
  const g = new THREE.BufferGeometry();
  const pos = [0, 0, 0, w, 0, 0, 0, h, 0, w, h, 0];
  // visto de fora (-z), +x fica à esquerda: u=1 em x=0 para o texto não sair espelhado
  const uv = [1, 0, 0, 0, 1, 1, 0, 1];
  const idx = [0, 2, 1, 1, 2, 3]; // normal -z
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
export function quadFacadeSide(x, z0, z1, h, mat) {
  const g = new THREE.BufferGeometry();
  const pos = [x, 0, z0, x, 0, z1, x, h, z0, x, h, z1];
  // visto de fora (+x), +z fica à esquerda: u=1 em z=0
  const uv = [1, 0, 0, 0, 1, 1, 0, 1];
  const idx = [0, 2, 1, 1, 2, 3]; // normal +x
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

function addInstanced(parent, geo, mat, list, shadow = true) {
  if (!list.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const d = new THREE.Object3D();
  list.forEach((it, i) => {
    d.position.set(it.p[0], it.p[1], it.p[2]);
    d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    const s = it.s ?? 1;
    d.scale.set(it.sx ?? s, it.sy ?? s, it.sz ?? s);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = shadow; mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function box(parent, w, h, d, mat, x, y, z, { cast = true, recv = true, rx = 0, ry = 0, rz = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = cast; m.receiveShadow = recv; parent.add(m);
  return m;
}

// Telhado de quatro águas com UV em metros (textura de telha repete)
function hipRoofGeometry(w, d, rise) {
  const W2 = w / 2, D2 = d / 2;
  const rl = Math.max(0, (w - d) / 2);
  // UV: 1 unidade = 2.0m horizontal / 2.4m no caimento
  const uS = 1 / 2.0, vS = 1 / 2.4;
  const slopeFront = Math.hypot(D2, rise) * vS;
  const slopeHip = Math.hypot(W2 - rl, rise) * vS;
  const A = [-W2, 0, -D2], Bc = [W2, 0, -D2], C = [W2, 0, D2], D = [-W2, 0, D2];
  const E = [-rl, rise, 0], F = [rl, rise, 0];
  const pos = [], uv = [];
  const tri = (p1, p2, p3, u1, u2, u3) => {
    pos.push(...p1, ...p2, ...p3); uv.push(...u1, ...u2, ...u3);
  };
  // face frontal (z=-D2): A,B,F,E — normal -z/up
  tri(A, F, Bc, [0, 0], [(W2 + rl) * uS, slopeFront], [w * uS, 0]);
  tri(A, E, F, [0, 0], [(W2 - rl) * uS, slopeFront], [(W2 + rl) * uS, slopeFront]);
  // face traseira (z=+D2): C,D,E,F — normal +z/up
  tri(C, E, D, [0, 0], [(W2 + rl) * uS, slopeFront], [w * uS, 0]);
  tri(C, F, E, [0, 0], [(W2 - rl) * uS, slopeFront], [(W2 + rl) * uS, slopeFront]);
  // água direita (x=+W2): B,C,F — normal +x/up
  tri(Bc, F, C, [0, 0], [d * uS / 2, slopeHip], [d * uS, 0]);
  // água esquerda (x=-W2): D,A,E — normal -x/up
  tri(D, E, A, [0, 0], [d * uS / 2, slopeHip], [d * uS, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function hipRoof(parent, w, d, rise, tileTex, x, y, z, tint = '#ffffff') {
  const map = tileTex.clone(); map.needsUpdate = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0, color: tint });
  const m = new THREE.Mesh(hipRoofGeometry(w, d, rise), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}

// ---------- montagem ----------
export function buildHero(T) {
  const group = new THREE.Group();
  group.name = 'hero';
  const { W, D, GF, FH, FLOORS, Y_ROOF } = B;
  const rnd = mulberry32(321);

  // Corpo sólido (paredes de fundo/laterais simples)
  box(group, W, Y_ROOF, D, M.wall, W / 2, Y_ROOF / 2, D / 2, { cast: true, recv: true });

  // Fachadas texturizadas (HD)
  const frontMat = new THREE.MeshStandardMaterial({ map: T.front, roughness: 0.86, metalness: 0 });
  const front = quadFacadeFront(W, Y_ROOF, frontMat);
  front.position.z = -0.03; front.castShadow = false; front.receiveShadow = true;
  group.add(front);

  const sideMat = new THREE.MeshStandardMaterial({ map: T.side, roughness: 0.86, metalness: 0 });
  const side = quadFacadeSide(W + 0.03, 0, D, Y_ROOF, sideMat);
  side.castShadow = false; side.receiveShadow = true;
  group.add(side);

  // Laje de cobertura
  const roofMat = new THREE.MeshStandardMaterial({ map: T.roofDeck, roughness: 0.95 });
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, D - 0.4), roofMat);
  roof.rotation.x = -Math.PI / 2; roof.position.set(W / 2, Y_ROOF + 0.025, D / 2);
  roof.receiveShadow = true; group.add(roof);

  // Parapeito + capa da cornija
  const PH = B.PARAPET;
  box(group, W + 0.3, PH, 0.26, M.wall, W / 2, Y_ROOF + PH / 2, 0.09);
  box(group, W + 0.54, 0.09, 0.42, M.trim, W / 2, Y_ROOF + PH + 0.045, 0.03);
  box(group, 0.26, PH, D, M.wall, W - 0.05, Y_ROOF + PH / 2, D / 2);
  box(group, 0.42, 0.09, D + 0.3, M.trim, W + 0.05, Y_ROOF + PH + 0.045, D / 2);
  box(group, 0.26, PH, D, M.wall, 0.05, Y_ROOF + PH / 2, D / 2);
  box(group, W + 0.3, PH, 0.26, M.wall, W / 2, Y_ROOF + PH / 2, D - 0.09);

  // ------- varandas instanciadas -------
  const slabs = [], railsF = [], railsS = [], balusters = [];
  const BW = 3.35, BD = 1.12, RT = 1.02, BAR_H = 0.96;
  const potList = [], foliageList = [], clothList = [];
  const clothCols = ['#f5f0e4', '#e27763', '#f2c14e', '#72a7c7', '#6aa36f', '#d98cb3', '#f3e3c1', '#9e6eb0'];

  // frente (z=0, projeta para -z)
  for (const bay of FRONT_BALCONY_BAYS) {
    const bx = bay * B.FRONT_BAY_W + B.FRONT_BAY_W / 2;
    for (let f = 0; f < FLOORS; f++) {
      const fb = GF + f * FH;
      slabs.push({ p: [bx, fb, -BD / 2] });
      // barras
      railsF.push({ p: [bx, fb + 0.08 + RT, -BD + 0.035] });
      railsF.push({ p: [bx, fb + 0.16, -BD + 0.035] });
      railsS.push({ p: [bx - BW / 2 + 0.03, fb + 0.08 + RT, -BD / 2] });
      railsS.push({ p: [bx + BW / 2 - 0.03, fb + 0.08 + RT, -BD / 2] });
      for (let i = 0; i < 13; i++) {
        const x = bx - BW / 2 + 0.14 + (i * (BW - 0.28)) / 12;
        balusters.push({ p: [x, fb + 0.59, -BD + 0.035] });
      }
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const z = -BD + 0.16 + i * 0.27;
          balusters.push({ p: [bx + sx * (BW / 2 - 0.03), fb + 0.59, z] });
        }
      }
      // plantas e roupas no varal (determinístico)
      const r = mulberry32(f * 97 + bay * 13 + 5);
      if (r() > 0.52) {
        const px = bx - BW / 2 + 0.35 + r() * 0.35, pz = -0.28;
        potList.push({ p: [px, fb + 0.08 + 0.15, pz], s: 0.9 + r() * 0.25 });
        const n = 3 + Math.floor(r() * 2);
        for (let k = 0; k < n; k++) {
          foliageList.push({
            p: [px + (r() - 0.5) * 0.26, fb + 0.08 + 0.42 + r() * 0.3, pz + (r() - 0.5) * 0.18],
            s: 0.16 + r() * 0.12, col: r() > 0.5 ? 0 : 1,
          });
        }
      }
      if (r() > 0.68) {
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const cx = bx - BW / 2 + 0.5 + r() * (BW - 1.0);
          clothList.push({
            p: [cx, fb + 0.08 + RT - 0.28 - r() * 0.08, -BD - 0.015],
            s: 0.8 + r() * 0.35, ry: (r() - 0.5) * 0.15,
            w: 0.32 + r() * 0.26, h: 0.5 + r() * 0.22, col: clothCols[Math.floor(r() * clothCols.length)],
            side: 'front',
          });
        }
      }
    }
  }
  // lateral (x=W, projeta para +x)
  for (const bay of SIDE_BALCONY_BAYS) {
    const bc = bay * B.SIDE_BAY_W + B.SIDE_BAY_W / 2;
    for (let f = 0; f < FLOORS; f++) {
      const fb = GF + f * FH;
      slabs.push({ p: [W + BD / 2, fb, bc], ry: Math.PI / 2 });
      railsF.push({ p: [W + BD - 0.035, fb + 0.08 + RT, bc], ry: Math.PI / 2 });
      railsF.push({ p: [W + BD - 0.035, fb + 0.16, bc], ry: Math.PI / 2 });
      railsS.push({ p: [W + BD / 2, fb + 0.08 + RT, bc - BW / 2 + 0.03], ry: Math.PI / 2 });
      railsS.push({ p: [W + BD / 2, fb + 0.08 + RT, bc + BW / 2 - 0.03], ry: Math.PI / 2 });
      for (let i = 0; i < 13; i++) {
        const z = bc - BW / 2 + 0.14 + (i * (BW - 0.28)) / 12;
        balusters.push({ p: [W + BD - 0.035, fb + 0.59, z] });
      }
      for (const sz of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const x = W + BD - 0.16 - i * 0.27;
          balusters.push({ p: [x, fb + 0.59, bc + sz * (BW / 2 - 0.03)] });
        }
      }
      const r = mulberry32(f * 61 + bay * 29 + 9);
      if (r() > 0.48) {
        const pz = bc - BW / 2 + 0.4 + r() * 0.35, px = W + 0.3;
        potList.push({ p: [px, fb + 0.08 + 0.15, pz], s: 0.85 + r() * 0.25 });
        for (let k = 0; k < 3; k++) {
          foliageList.push({
            p: [px + (r() - 0.5) * 0.18, fb + 0.08 + 0.42 + r() * 0.28, pz + (r() - 0.5) * 0.24],
            s: 0.15 + r() * 0.1, col: r() > 0.5 ? 0 : 1,
          });
        }
      }
      if (r() > 0.7) {
        const n = 1 + Math.floor(r() * 2);
        for (let k = 0; k < n; k++) {
          clothList.push({
            p: [W + BD + 0.015, fb + 0.08 + RT - 0.28 - r() * 0.08, bc - BW / 2 + 0.5 + r() * (BW - 1)],
            s: 0.85 + r() * 0.3, ry: Math.PI / 2 + (r() - 0.5) * 0.15,
            w: 0.32 + r() * 0.24, h: 0.48 + r() * 0.24, col: clothCols[Math.floor(r() * clothCols.length)],
            side: 'side',
          });
        }
      }
    }
  }
  addInstanced(group, new THREE.BoxGeometry(BW, 0.16, BD), M.slab, slabs);
  addInstanced(group, new THREE.BoxGeometry(BW, 0.06, 0.06), M.metal, railsF);
  addInstanced(group, new THREE.BoxGeometry(0.06, 0.06, BD), M.metal, railsS);
  addInstanced(group, new THREE.BoxGeometry(0.028, BAR_H, 0.028), M.metal, balusters);
  // vasos + folhagens
  if (potList.length) {
    const potGeo = new THREE.CylinderGeometry(0.16, 0.115, 0.3, 12);
    addInstanced(group, potGeo, M.pot, potList);
    const folGeo = new THREE.IcosahedronGeometry(1, 1);
    const folA = foliageList.filter((x) => x.col === 0), folB = foliageList.filter((x) => x.col === 1);
    addInstanced(group, folGeo, M.leaf, folA.map((x) => ({ p: x.p, s: x.s })));
    addInstanced(group, folGeo, M.leaf2, folB.map((x) => ({ p: x.p, s: x.s })));
  }
  // roupas no varal das varandas
  for (const cl of clothList) {
    const mat = new THREE.MeshStandardMaterial({ color: cl.col, roughness: 0.9, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(cl.w, cl.h, 2, 3), mat);
    // leve ondulação
    const pa = m.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getY(i) * 7 + pa.getX(i) * 5) * 0.03);
    m.geometry.computeVertexNormals();
    m.position.set(cl.p[0], cl.p[1], cl.p[2]); m.rotation.y = cl.ry;
    m.castShadow = true; m.receiveShadow = true; group.add(m);
  }

  // ------- peitoris 3D + ares-condicionados -------
  const sillGeo = new THREE.BoxGeometry(2.06, 0.07, 0.16);
  const sillList = [];
  for (const bay of FRONT_WINDOW_BAYS) {
    const bx = bay * B.FRONT_BAY_W + B.FRONT_BAY_W / 2;
    for (let f = 0; f < FLOORS; f++) {
      sillList.push({ p: [bx, GF + f * FH + 0.95 - 0.035, -0.07] });
    }
  }
  for (const bay of SIDE_WINDOW_BAYS) {
    const bc = bay * B.SIDE_BAY_W + B.SIDE_BAY_W / 2;
    for (let f = 0; f < FLOORS; f++) {
      sillList.push({ p: [W + 0.07, GF + f * FH + 0.95 - 0.035, bc], ry: Math.PI / 2 });
    }
  }
  addInstanced(group, sillGeo, M.trim, sillList);

  // AC: corpo + grade frontal (local -z); vira com ry
  const acBodyMat = new THREE.MeshStandardMaterial({ color: '#e6e1d3', roughness: 0.7 });
  const acGrilleMat = new THREE.MeshStandardMaterial({ map: T.acGrille, roughness: 0.65 });
  const acBodyGeo = new THREE.BoxGeometry(0.86, 0.5, 0.3);
  const acGrilleGeo = new THREE.PlaneGeometry(0.80, 0.44);
  const acBodyList = [], acGrilleList = [];
  for (const ac of FRONT_AC) {
    const bx = ac.bay * B.FRONT_BAY_W + B.FRONT_BAY_W / 2;
    const y = GF + ac.floor * FH + 0.48;
    acBodyList.push({ p: [bx, y, -0.18] });
    acGrilleList.push({ p: [bx, y, -0.335] });
  }
  for (const ac of SIDE_AC) {
    const bc = ac.bay * B.SIDE_BAY_W + B.SIDE_BAY_W / 2;
    const y = GF + ac.floor * FH + 0.48;
    acBodyList.push({ p: [W + 0.18, y, bc], ry: Math.PI / 2 });
    acGrilleList.push({ p: [W + 0.335, y, bc], ry: Math.PI / 2 });
  }
  addInstanced(group, acBodyGeo, acBodyMat, acBodyList);
  // cuidado com orientação: para a frente (-z) o plano padrão já olha para -z? PlaneGeometry normal +z.
  // Para a frente queremos normal -z => ry = PI. Para a lateral queremos normal +x => ry = +PI/2.
  const grilleFix = acGrilleList.map((it, i) => {
    if (i < FRONT_AC.length) return { p: it.p, ry: Math.PI };
    return { p: it.p, ry: Math.PI / 2 };
  });
  addInstanced(group, acGrilleGeo, acGrilleMat, grilleFix, false);

  // ------- degrau + puxadores da entrada -------
  const cxDoor = 7 * B.FRONT_BAY_W + B.FRONT_BAY_W / 2;
  box(group, 3.0, 0.17, 0.55, new THREE.MeshStandardMaterial({ color: '#d6ccb8', roughness: 0.85 }), cxDoor, 0.085, -0.28);
  box(group, 3.0, 0.05, 0.6, new THREE.MeshStandardMaterial({ color: '#e6ddcb', roughness: 0.8 }), cxDoor, 0.17, -0.3);
  const handleMat = new THREE.MeshStandardMaterial({ color: '#c8a45c', roughness: 0.35, metalness: 0.7 });
  for (const sx of [-0.26, 0.26]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 10), handleMat);
    h.position.set(cxDoor + sx, 1.28, -0.10); h.castShadow = true; group.add(h);
    for (const dy of [-0.3, 0.3]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.09), handleMat);
      post.position.set(cxDoor + sx, 1.28 + dy, -0.055); group.add(post);
    }
  }

  // ------- toldos -------
  const stripeTex = T.awning; // repeat já configurado por toldo com clone
  function buildAwning(length, mat, valanceMat) {
    const g = new THREE.Group();
    const run = 1.48, drop = 0.44;
    const slope = Math.hypot(run, drop);
    const ang = Math.atan2(drop, run);
    const top = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, slope), mat);
    top.rotation.x = -ang;
    top.position.set(0, -(drop / 2), -(run / 2));
    top.castShadow = true; top.receiveShadow = true; g.add(top);
    // barra frontal
    const bar = new THREE.Mesh(new THREE.BoxGeometry(length, 0.06, 0.05), M.metal);
    bar.position.set(0, -drop - 0.02, -run - 0.01); bar.castShadow = true; g.add(bar);
    // sanefa recortada
    const val = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.30), valanceMat);
    val.position.set(0, -drop - 0.16, -run - 0.03);
    val.castShadow = true; g.add(val);
    // suportes laterais
    for (const sx of [-length / 2 + 0.4, length / 2 - 0.4]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, slope, 8), M.darkMetal);
      rod.position.set(sx, -drop / 2 - 0.04, -run / 2);
      rod.rotation.x = Math.PI / 2 - ang; g.add(rod);
    }
    return g;
  }
  // frontal cobre bays 0..7 (x 0.35 .. 36.64)
  {
    const len = 36.3;
    const map = stripeTex.clone(); map.needsUpdate = true; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(len / 1.7, 1);
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide });
    const vmap = T.valance.clone(); vmap.needsUpdate = true; vmap.wrapS = vmap.wrapT = THREE.RepeatWrapping;
    vmap.repeat.set(len / 1.6, 1);
    const vmat = new THREE.MeshStandardMaterial({ map: vmap, roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.5 });
    const aw = buildAwning(len, mat, vmat);
    aw.position.set(0.35 + len / 2, 3.30 - 0.02, -0.04);
    group.add(aw);
  }
  // lateral cobre z 0.35 .. 6.25 (projeta +x)
  {
    const len = 5.9;
    const map = stripeTex.clone(); map.needsUpdate = true; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(len / 1.7, 1);
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide });
    const vmap = T.valance.clone(); vmap.needsUpdate = true; vmap.wrapS = vmap.wrapT = THREE.RepeatWrapping;
    vmap.repeat.set(len / 1.6, 1);
    const vmat = new THREE.MeshStandardMaterial({ map: vmap, roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.5 });
    const aw = buildAwning(len, mat, vmat);
    aw.rotation.y = -Math.PI / 2;
    aw.position.set(W + 0.04, 3.30 - 0.02, 0.35 + len / 2);
    group.add(aw);
  }

  // ------- cobertura: casa de máquinas, caixas d'água, antenas, varal, placas -------
  const roofY = Y_ROOF + 0.02;
  const pentMat = new THREE.MeshStandardMaterial({ color: '#ead8b8', roughness: 0.9 });
  // casa de máquinas principal
  const px0 = 25.5, pz0 = 7.5, pw = 9.0, pd = 6.6, ph = 2.0;
  box(group, pw, ph, pd, pentMat, px0 + pw / 2, roofY + ph / 2, pz0 + pd / 2);
  // porta e veneziana na casa de máquinas (lado da frente -z)
  box(group, 0.95, 1.72, 0.08, new THREE.MeshStandardMaterial({ color: PAL.green, roughness: 0.7 }), px0 + 1.5, roofY + 0.88, pz0 - 0.02);
  const louverMat = new THREE.MeshStandardMaterial({ color: '#c9c1ad', roughness: 0.75 });
  for (let i = 0; i < 4; i++) box(group, 1.2, 0.06, 0.06, louverMat, px0 + 5.2, roofY + 0.8 + i * 0.28, pz0 - 0.02, { rx: 0.4 });
  hipRoof(group, pw + 0.9, pd + 0.9, 1.42, T.tiles, px0 + pw / 2, roofY + ph, pz0 + pd / 2, '#fff3ea');
  // segunda casinha (escada) com telhado menor
  const sx0 = 5.6, sz0 = 12.2, sw = 3.6, sd = 3.4, sh = 1.65;
  box(group, sw, sh, sd, pentMat, sx0 + sw / 2, roofY + sh / 2, sz0 + sd / 2);
  hipRoof(group, sw + 0.7, sd + 0.7, 0.85, T.tiles, sx0 + sw / 2, roofY + sh, sz0 + sd / 2, '#ffeadf');
  // porta da escada
  box(group, 0.85, 1.35, 0.06, new THREE.MeshStandardMaterial({ color: '#6d5a45', roughness: 0.8 }), sx0 + 2.55, roofY + 0.68, sz0 - 0.02);

  // caixas d'água sobre suportes
  function waterTank(x, z, r, h, mat, lidColor) {
    const g = new THREE.Group();
    const legH = 0.62;
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, legH, 0.11), M.darkMetal);
      leg.position.set(dx * r * 0.72, legH / 2, dz * r * 0.72); leg.castShadow = true; g.add(leg);
    }
    // travessas
    box(g, r * 1.55, 0.08, 0.09, M.darkMetal, 0, legH - 0.05, -r * 0.72);
    box(g, r * 1.55, 0.08, 0.09, M.darkMetal, 0, legH - 0.05, r * 0.72);
    box(g, 0.09, 0.08, r * 1.55, M.darkMetal, -r * 0.72, legH - 0.05, 0);
    box(g, 0.09, 0.08, r * 1.55, M.darkMetal, r * 0.72, legH - 0.05, 0);
    // corpo cilíndrico com gomos
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, h, 28, 1, false), mat);
    body.position.y = legH + h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * (1.0 + 0.015 * (i % 2)), 0.035, 6, 28), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = legH + (h * (i + 0.5)) / 4; g.add(ring);
    }
    const lid = new THREE.Mesh(new THREE.ConeGeometry(r * 1.05, 0.36, 28), new THREE.MeshStandardMaterial({ color: lidColor, roughness: 0.5 }));
    lid.position.y = legH + h + 0.18; lid.castShadow = true; g.add(lid);
    // pequena tampa / respiro
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10), M.darkMetal);
    cap.position.y = legH + h + 0.4; g.add(cap);
    // escadinha lateral
    for (let i = 0; i < 4; i++) {
      box(g, 0.34, 0.035, 0.035, M.darkMetal, r + 0.02, legH + 0.3 + i * 0.42, 0.15);
    }
    g.position.set(x, roofY, z);
    group.add(g);
  }
  waterTank(38.6, 4.6, 1.14, 1.85, M.waterTank, '#1f5f7d');
  waterTank(38.9, 13.6, 0.74, 1.28, M.steelTank, '#8c9497');

  // antenas
  function antenna(x, z, h, bars = 4, hasDish = false) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 8), M.darkMetal);
    pole.position.y = h / 2; pole.castShadow = true; g.add(pole);
    for (let i = 0; i < bars; i++) {
      const w = 1.1 - i * 0.12;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.035), M.darkMetal);
      bar.position.set(0, h * 0.68 + i * 0.22, 0); bar.castShadow = true; g.add(bar);
      for (const dx of [-w / 2, w / 2]) {
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.34), M.darkMetal);
        tip.position.set(dx, h * 0.68 + i * 0.22, 0); g.add(tip);
      }
    }
    if (hasDish) {
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.23, 0.18, 22), new THREE.MeshStandardMaterial({ color: '#ddd9cd', roughness: 0.6 }));
      dish.position.set(0.55, h * 0.42, -0.2); dish.rotation.set(0.85, 0.4, 0.35); dish.castShadow = true; g.add(dish);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), M.darkMetal);
      arm.position.set(0.4, h * 0.42, 0.05); arm.rotation.set(0.85, 0.4, 0.35); g.add(arm);
    }
    g.position.set(x, roofY, z); group.add(g);
  }
  antenna(10.8, 16.2, 3.5, 5, true);
  antenna(36.2, 15.8, 3.9, 4, false);
  antenna(33.0, 15.2, 2.8, 4, true);
  antenna(16.5, 16.8, 2.6, 3, false);

  // placa solar / aquecedor
  {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.07, 1.5), new THREE.MeshStandardMaterial({ color: '#1e3f5c', roughness: 0.28, metalness: 0.35 }));
    panel.position.set(0, 0.62, 0); panel.rotation.x = -0.42; panel.castShadow = true; g.add(panel);
    // grade de coletores
    for (let i = 0; i < 6; i++) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 1.56), new THREE.MeshStandardMaterial({ color: '#e8e2d6', roughness: 0.6 }));
      col.position.set(-1.1 + i * 0.44, 0.69, 0); col.rotation.x = -0.42; g.add(col);
    }
    // boiler cilíndrico
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 2.5, 16), new THREE.MeshStandardMaterial({ color: '#c9c6bd', roughness: 0.4, metalness: 0.5 }));
    boiler.rotation.z = Math.PI / 2; boiler.position.set(0, 1.42, 0.5); boiler.castShadow = true; g.add(boiler);
    for (const sx of [-1.0, 1.0]) for (const sz of [-0.5, 0.5]) box(g, 0.06, 1.0, 0.06, M.darkMetal, sx, 0.5, sz);
    g.position.set(14.5, roofY, 6.0);
    g.rotation.y = 0.08;
    group.add(g);
  }

  // armário/condensadores extra na laje
  box(group, 1.15, 0.85, 0.55, acBodyMat, 22.0, roofY + 0.43, 14.5);
  box(group, 1.15, 0.85, 0.55, acBodyMat, 20.5, roofY + 0.43, 14.5);
  for (const x of [21.45, 22.55]) {
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), acGrilleMat);
    gr.position.set(x, roofY + 0.45, 14.22); gr.rotation.y = Math.PI; group.add(gr);
  }

  // varal no telhado
  {
    const g = new THREE.Group();
    const y0 = roofY;
    for (const x of [16.2, 21.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.95, 8), M.metal);
      post.position.set(x, y0 + 0.975, 7.0); post.castShadow = true; g.add(post);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.3), M.darkMetal);
      base.position.set(x, y0 + 0.05, 7.0); g.add(base);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, 0.045), M.metal);
      arm.position.set(x, y0 + 1.86, 7.0); g.add(arm);
    }
    // cordas (2 alturas) — finas
    for (const yy of [1.84, 1.30]) {
      const rope = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.018, 0.018), new THREE.MeshStandardMaterial({ color: '#e9e2cf', roughness: 0.8 }));
      rope.position.set(18.9, y0 + yy, 7.0); g.add(rope);
    }
    const cols = ['#f6f1e6', '#e45a4f', '#f2c14e', '#5da4c9', '#79a86b', '#f0b6c8', '#ffffff', '#e88b4d'];
    const rr = mulberry32(606);
    for (let i = 0; i < 9; i++) {
      const x = 16.55 + i * 0.62 + rr() * 0.1;
      const w = 0.42 + rr() * 0.14, h = 0.55 + rr() * 0.3;
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 2, 3), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.9, side: THREE.DoubleSide }));
      const pa = cloth.geometry.attributes.position;
      for (let k = 0; k < pa.count; k++) pa.setZ(k, Math.sin(pa.getY(k) * 8 + i) * 0.035);
      cloth.geometry.computeVertexNormals();
      cloth.position.set(x, y0 + 1.84 - h / 2 - 0.02, 7.0 + 0.02 * (i % 2 ? 1 : -1));
      cloth.rotation.y = (rr() - 0.5) * 0.16;
      cloth.castShadow = true; g.add(cloth);
    }
    // toalha mais comprida no segundo fio
    const towel = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.95, 2, 3), new THREE.MeshStandardMaterial({ color: '#6fb0c8', roughness: 0.9, side: THREE.DoubleSide }));
    towel.position.set(19.6, y0 + 1.30 - 0.47, 7.0); towel.castShadow = true; g.add(towel);
    group.add(g);
  }

  // vasos decorativos no parapeito / canto da laje
  const potR = [], folR = [];
  for (const [x, z] of [[3.0, 1.0], [4.0, 1.0], [22.0, 1.0], [43.0, 1.1], [42.4, 1.1], [30.0, 17.4]]) {
    potR.push({ p: [x, roofY + 0.15, z], s: 1.15 });
    for (let k = 0; k < 4; k++) folR.push({ p: [x + (rnd() - 0.5) * 0.5, roofY + 0.5 + rnd() * 0.35, z + (rnd() - 0.5) * 0.3], s: 0.17 + rnd() * 0.12 });
  }
  addInstanced(group, new THREE.CylinderGeometry(0.17, 0.12, 0.3, 12), M.pot, potR);
  addInstanced(group, new THREE.IcosahedronGeometry(1, 1), M.leaf, folR);

  return group;
}
