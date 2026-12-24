// Pessoas, cachorro e pombos do diorama — miniaturas estilizadas com poses e acessórios.
import * as THREE from 'three';
import { mulberry32 } from './kit-core.js';

const SM = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide, emissive: o.emissive || '#000000', emissiveIntensity: o.ei ?? 0 });
const GEO = {
  head: new THREE.SphereGeometry(0.135, 16, 12),
  hair: new THREE.SphereGeometry(0.146, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
  eye: new THREE.SphereGeometry(0.017, 8, 6),
  hand: new THREE.SphereGeometry(0.052, 8, 6),
  foot: new THREE.BoxGeometry(0.11, 0.07, 0.24),
  torso: new THREE.CylinderGeometry(0.2, 0.16, 0.54, 14),
  shoulder: new THREE.SphereGeometry(0.2, 12, 8),
  thigh: new THREE.CylinderGeometry(0.074, 0.064, 0.42, 10),
  shin: new THREE.CylinderGeometry(0.06, 0.05, 0.4, 10),
  arm: new THREE.CylinderGeometry(0.052, 0.044, 0.5, 10),
  neck: new THREE.CylinderGeometry(0.048, 0.055, 0.1, 8),
};

function part(parent, geo, mat, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  m.castShadow = o.cast ?? true; m.receiveShadow = false;
  parent.add(m); return m;
}

// Pessoa em miniatura. Altura ~1,68 m. Modelo olha para +z.
// o: { skin, hair, hairStyle:'short'|'long'|'bun'|'bald'|'cap'|'helmet', shirt, pants, shoes,
//      height, build, pose:'stand'|'walk'|'sit'|'reach'|'talk'|'phone'|'carry'|'cross',
//      apron, bag:{type,color}, capColor, helmetColor, kid, glasses, beard, skirt }
export function makePerson(o = {}) {
  const g = new THREE.Group();
  const rnd = mulberry32(o.seed || 7);
  const skin = SM(o.skin || '#c98a5e', { rough: 0.72 });
  const hairM = SM(o.hair || '#2b211b', { rough: 0.9 });
  const shirt = SM(o.shirt || '#d9d2c2');
  const pants = SM(o.pants || '#3b4654');
  const shoeM = SM(o.shoes || '#2a2622', { rough: 0.65 });
  const pose = o.pose || 'stand';
  const H = o.height || 1.0;

  // ---- pernas (grupos com quadril e joelho) ----
  const legPose = {
    stand: [[0.03, 0.02], [-0.03, 0.0]],
    walk: [[-0.42, 0.42], [0.38, 0.1]],
    sit: [[-1.46, 1.46], [-1.46, 1.46]],
    reach: [[0.04, 0.02], [-0.04, 0.02]],
    talk: [[0.06, 0.02], [-0.05, 0.04]],
    phone: [[0.02, 0.02], [-0.02, 0.0]],
    carry: [[-0.08, 0.05], [0.1, 0.02]],
  }[pose] || [[0, 0], [0, 0]];
  const hipY = 0.86;
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    const [hrx, krx] = legPose[i];
    const hip = new THREE.Group(); hip.position.set(sx * 0.085, hipY, 0); hip.rotation.x = hrx;
    part(hip, GEO.thigh, o.skirt ? skin : pants, 0, -0.2, 0);
    const knee = new THREE.Group(); knee.position.set(0, -0.41, 0); knee.rotation.x = krx;
    part(knee, GEO.shin, o.skirt && o.skirt !== 'long' ? skin : pants, 0, -0.19, 0);
    part(knee, GEO.foot, shoeM, 0, -0.4, 0.055);
    hip.add(knee); g.add(hip);
  }
  // saia (opcional)
  if (o.skirt) part(g, new THREE.CylinderGeometry(0.17, o.skirt === 'long' ? 0.27 : 0.23, o.skirt === 'long' ? 0.66 : 0.36, 14), SM(o.skirtColor || o.shirt), 0, o.skirt === 'long' ? 0.66 : 0.8, 0, { sz: 0.8 });
  // quadril / torso
  part(g, GEO.torso, o.apron ? shirt : shirt, 0, 1.15, 0, { sz: 0.62 });
  part(g, GEO.shoulder, shirt, 0, 1.4, 0, { sy: 0.52, sz: 0.62 });
  part(g, new THREE.CylinderGeometry(0.155, 0.17, 0.16, 12), pants, 0, 0.88, 0, { sz: 0.64 });
  // pescoço e cabeça
  part(g, GEO.neck, skin, 0, 1.47, 0);
  const head = new THREE.Group(); head.position.set(0, 1.6, 0); g.add(head);
  part(head, GEO.head, skin, 0, 0, 0, { sx: 0.94, sy: 1.05, sz: 0.98 });
  part(head, new THREE.SphereGeometry(0.032, 8, 6), skin, 0, -0.015, 0.128, { sx: 0.85, sy: 1.1, cast: false });
  // olhos
  if (!o.noEyes) {
    for (const sx of [-1, 1]) part(head, GEO.eye, SM('#1d1a18', { rough: 0.4 }), sx * 0.046, 0.025, 0.118, { cast: false });
  }
  // cabelo / chapéu / capacete
  const style = o.hairStyle || 'short';
  if (style !== 'bald' && style !== 'cap' && style !== 'helmet') {
    part(head, GEO.hair, hairM, 0, 0.012, -0.012, { rx: -0.12 });
    if (style === 'long') {
      part(head, new THREE.CapsuleGeometry(0.115, 0.24, 4, 10), hairM, 0, -0.13, -0.075, { sx: 1.08, sz: 0.55 });
      for (const sx of [-1, 1]) part(head, new THREE.CapsuleGeometry(0.04, 0.2, 4, 8), hairM, sx * 0.13, -0.1, 0.02);
    } else if (style === 'bun') {
      part(head, new THREE.SphereGeometry(0.065, 10, 8), hairM, 0, 0.13, -0.09);
    }
  } else if (style === 'bald') {
    if (o.hair) part(head, GEO.hair, hairM, 0, -0.015, -0.02, { rx: -0.35, sy: 0.6 });
  } else if (style === 'cap') {
    part(head, GEO.hair, hairM, 0, 0.0, -0.02, { rx: -0.3, sy: 0.7 });
    const capM = SM(o.capColor || '#2c5f57');
    part(head, new THREE.SphereGeometry(0.148, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), capM, 0, 0.035, 0);
    part(head, new THREE.CylinderGeometry(0.15, 0.15, 0.02, 14, 1, false, 0, Math.PI), capM, 0, 0.04, 0.11, { ry: 0, rx: 0.1, sx: 1, sz: 0.8 });
    part(head, new THREE.BoxGeometry(0.12, 0.018, 0.12), capM, 0, 0.04, 0.155, { rx: 0.1 });
  } else if (style === 'helmet') {
    const helmM = SM(o.helmetColor || '#d9d4c3', { rough: 0.35, metal: 0.1 });
    part(head, new THREE.SphereGeometry(0.162, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), helmM, 0, 0.015, 0);
    part(head, new THREE.BoxGeometry(0.23, 0.085, 0.05), SM('#26343c', { rough: 0.15, metal: 0.5 }), 0, 0.02, 0.14);
  }
  if (o.beard) part(head, GEO.hair, hairM, 0, -0.085, 0.02, { rx: 0.35, sx: 0.82, sy: 0.55, sz: 0.85 });
  if (o.glasses) for (const sx of [-1, 1]) part(head, new THREE.BoxGeometry(0.062, 0.042, 0.012), SM('#222', { rough: 0.3 }), sx * 0.047, 0.025, 0.128, { cast: false });

  // ---- braços (pivô no ombro) ----
  const armPose = {
    stand: [[0.08, 0.08], [0.08, -0.08]],
    walk: [[0.42, 0.07], [-0.38, -0.07]],
    sit: [[-0.95, 0.2], [-0.55, -0.12]],
    reach: [[-1.25, 0.18], [-0.5, -0.12]],
    talk: [[-0.55, 0.42], [-1.15, -0.3]],
    phone: [[-1.55, 0.55], [0.15, -0.1]],
    carry: [[-0.95, 0.12], [-0.95, -0.12]],
  }[pose] || [[0.08, 0.08], [0.08, -0.08]];
  const arms = [];
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    const [arx, az] = armPose[i];
    const a = new THREE.Group(); a.position.set(sx * 0.235, 1.4, 0);
    a.rotation.set(arx, 0, sx * (0.09 + Math.abs(az) * 0.9));
    part(a, new THREE.SphereGeometry(0.07, 10, 8), shirt, 0, 0, 0);
    const sleeveLen = o.shortSleeve ? 0.2 : 0.5;
    part(a, GEO.arm, shirt, 0, -0.24, 0, { sy: o.shortSleeve ? 0.5 : 1, cast: true });
    part(a, new THREE.CylinderGeometry(0.043, 0.04, 0.5 - (sleeveLen - 0.2), 10), o.shortSleeve ? skin : shirt, 0, o.shortSleeve ? -0.38 : -0.45, 0, { sy: o.shortSleeve ? 0.72 : 1 });
    part(a, GEO.hand, skin, 0, -0.57, 0);
    g.add(a); arms.push(a);
  }
  // acessórios
  if (o.apron) {
    const ap = SM(o.apron);
    part(g, new THREE.BoxGeometry(0.3, 0.56, 0.025), ap, 0, 1.02, 0.125, { rx: -0.03 });
    part(g, new THREE.BoxGeometry(0.12, 0.3, 0.02), SM(o.shirt), 0, 1.34, 0.135, { cast: false });
    part(g, new THREE.BoxGeometry(0.26, 0.2, 0.02), ap, 0, 0.84, 0.14, { cast: false });
  }
  if (o.bag) {
    const bagM = SM(o.bag.color || '#d9c49a');
    const b = new THREE.Group();
    if (o.bag.type === 'paper') {
      part(b, new THREE.BoxGeometry(0.24, 0.3, 0.13), bagM, 0, -0.16, 0);
      part(b, new THREE.BoxGeometry(0.24, 0.06, 0.135), SM(o.bag.accent || '#2f6b4f'), 0, -0.08, 0);
      part(b, new THREE.TorusGeometry(0.06, 0.012, 6, 12), bagM, 0, 0.0, 0, { cast: false });
    } else if (o.bag.type === 'tote') {
      part(b, new THREE.BoxGeometry(0.3, 0.34, 0.1), bagM, 0, -0.26, 0.02);
      for (const sx of [-1, 1]) part(b, new THREE.BoxGeometry(0.025, 0.24, 0.02), bagM, sx * 0.1, -0.02, 0.02, { cast: false });
      // baguete ou alface saindo da sacola
      part(b, new THREE.CapsuleGeometry(0.035, 0.22, 3, 6), SM('#cf9a52'), 0.07, 0.08, 0.03, { rz: 0.25, cast: false });
    } else if (o.bag.type === 'backpack') {
      part(g, new THREE.BoxGeometry(0.3, 0.4, 0.14), bagM, 0, 1.2, -0.16);
      part(g, new THREE.BoxGeometry(0.24, 0.16, 0.05), bagM, 0, 1.08, -0.245, { cast: false });
      for (const sx of [-1, 1]) part(g, new THREE.BoxGeometry(0.04, 0.4, 0.02), bagM, sx * 0.13, 1.32, 0.12, { cast: false, rx: 0.1 });
    }
    arms[1].add(b); b.position.set(0, -0.54, 0.02);
  }
  if (o.phone) {
    part(arms[1], new THREE.BoxGeometry(0.07, 0.13, 0.015), SM('#1d2226', { rough: 0.25 }), 0, -0.68, 0.06, { cast: false });
  }
  g.scale.setScalar(H * (o.kid ? 0.66 : 1));
  if (o.kid) g.scale.set(H * 0.66 * 1.08, H * 0.66, H * 0.66 * 1.08);
  g.userData = { arms, pose, height: 1.68 * H * (o.kid ? 0.66 : 1), head };
  return g;
}

// Cachorro caramelo (vira-lata) olhando para +x
export function makeDog(scale = 1, o = {}) {
  const g = new THREE.Group();
  const fur = SM(o.coat || '#c78b4e', { rough: 0.92 }), darkFur = SM(o.dark || '#9a6535', { rough: 0.92 });
  const body = part(g, new THREE.CapsuleGeometry(0.095, 0.3, 6, 12), fur, 0, 0.37, 0, { rz: Math.PI / 2 });
  part(g, new THREE.SphereGeometry(0.115, 12, 10), fur, 0.2, 0.38, 0, { sx: 0.95 });
  for (const sx of [-0.15, 0.14]) for (const sz of [-0.07, 0.07]) {
    part(g, new THREE.CylinderGeometry(0.032, 0.027, 0.24, 8), fur, sx, 0.13, sz);
    part(g, new THREE.BoxGeometry(0.07, 0.04, 0.08), darkFur, sx + 0.02, 0.025, sz, { cast: false });
  }
  // pescoço + cabeça
  part(g, new THREE.CylinderGeometry(0.06, 0.08, 0.2, 10), fur, 0.24, 0.5, 0, { rz: -0.55 });
  part(g, new THREE.SphereGeometry(0.1, 14, 10), fur, 0.33, 0.61, 0, { sx: 1.08, sy: 0.95 });
  part(g, new THREE.BoxGeometry(0.13, 0.07, 0.075), fur, 0.425, 0.575, 0, { rz: -0.08 });
  part(g, new THREE.SphereGeometry(0.022, 8, 6), SM('#231e1b', { rough: 0.4 }), 0.49, 0.585, 0, { cast: false });
  // orelhas caídas
  for (const sz of [-1, 1]) part(g, new THREE.ConeGeometry(0.045, 0.13, 6), darkFur, 0.29, 0.68, sz * 0.075, { rz: 0.5, rx: sz * 0.55 });
  // coleira (vermelha por padrão; cor opcional via look string)
  part(g, new THREE.TorusGeometry(0.072, 0.016, 6, 14), SM(o.collar || '#c23a31'), 0.235, 0.475, 0, { rz: -0.55 + Math.PI / 2, cast: false });
  // rabo
  part(g, new THREE.CylinderGeometry(0.022, 0.034, 0.28, 8), fur, -0.26, 0.52, 0.02, { rz: 0.5 });
  g.scale.setScalar(scale);
  return g;
}

// Pombo (olha para +x)
export function makePigeon(scale = 1, o = {}) {
  const g = new THREE.Group();
  const gray = SM(o.body || '#8b8f95', { rough: 0.85 }), dark = SM(o.dark || '#5a6069', { rough: 0.85 }), neck = SM(o.neck || '#6d7f87', { rough: 0.7 });
  part(g, new THREE.SphereGeometry(0.07, 10, 8), gray, 0, 0.11, 0, { sx: 1.5, sy: 1.0, sz: 0.9 });
  part(g, new THREE.SphereGeometry(0.036, 8, 6), neck, 0.1, 0.17, 0, { cast: false });
  part(g, new THREE.ConeGeometry(0.013, 0.045, 6), dark, 0.145, 0.168, 0, { rz: -Math.PI / 2, cast: false });
  part(g, new THREE.BoxGeometry(0.12, 0.022, 0.06), dark, -0.13, 0.115, 0, { rz: 0.28, cast: false });
  part(g, new THREE.BoxGeometry(0.1, 0.02, 0.032), dark, 0, 0.16, -0.055, { rz: 0.25, cast: false });
  part(g, new THREE.BoxGeometry(0.1, 0.02, 0.032), dark, 0, 0.16, 0.055, { rz: 0.25, cast: false });
  for (const sz of [-0.025, 0.025]) part(g, new THREE.CylinderGeometry(0.007, 0.007, 0.08, 6), SM(o.feet || '#c96a5a'), 0, 0.04, sz, { cast: false });
  g.scale.setScalar(scale);
  return g;
}

// ---------- Vegetação ----------
function frondGeometry(len = 2.8, width = 0.6) {
  const seg = 12, pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, x = len * t;
    const w = width * Math.pow(Math.sin(Math.min(1, t * 1.06) * Math.PI), 0.55) * (0.5 + 0.5 * (1 - t)) + 0.025;
    const y = 0.95 * t - 1.15 * t * t;
    pos.push(x, y - 0.11, -w / 2, x, y + 0.05, 0, x, y - 0.11, w / 2);
    uv.push(t, 0, t, 0.5, t, 1);
    if (i < seg) {
      const a = i * 3;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      idx.push(a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function makePalm(height = 7.6, seed = 1) {
  const g = new THREE.Group(); const rnd = mulberry32(seed);
  const segs = 8, lean = 0.5 + rnd() * 0.25;
  const trunkA = SM('#8d7c60', { rough: 0.95 }), trunkB = SM('#796950', { rough: 0.95 }), ringM = SM('#655740', { rough: 0.95 });
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs, tm = (t0 + t1) / 2;
    const rB = 0.25 - 0.12 * t0, rT = 0.25 - 0.12 * t1;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, height / segs + 0.05, 10), i % 2 ? trunkA : trunkB);
    seg.position.set(lean * tm * tm, height * tm, 0);
    seg.rotation.z = -Math.atan((lean * (t1 * t1 - t0 * t0)) / (height / segs));
    seg.castShadow = true; seg.receiveShadow = true; g.add(seg);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rT + 0.012, 0.024, 6, 12), ringM);
    ring.rotation.x = Math.PI / 2; ring.position.set(lean * t1 * t1, height * t1, 0); g.add(ring);
  }
  const crown = new THREE.Group(); crown.position.set(lean, height, 0); g.add(crown);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), SM('#6b5b40', { rough: 0.9 })); core.position.y = 0.02; core.castShadow = true; crown.add(core);
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), SM('#6f4b2a', { rough: 0.8 }));
    c.position.set(Math.cos(i * 2.1) * 0.24, -0.22, Math.sin(i * 2.1) * 0.24); c.castShadow = true; crown.add(c);
  }
  const fGeo = frondGeometry(2.85, 0.62);
  const fA = SM('#4c7d3f', { rough: 0.82, side: THREE.DoubleSide }), fB = SM('#639552', { rough: 0.82, side: THREE.DoubleSide });
  const n = 11;
  for (let i = 0; i < n; i++) {
    const holder = new THREE.Group();
    holder.rotation.y = (i / n) * Math.PI * 2 + 0.25 + (rnd() - 0.5) * 0.3;
    const fr = new THREE.Mesh(fGeo, i % 2 ? fA : fB);
    fr.rotation.z = 0.1 + (rnd() - 0.5) * 0.25 + (i % 3) * 0.09;
    fr.position.y = 0.12 + (i % 2) * 0.05;
    fr.castShadow = true; holder.add(fr); crown.add(holder);
  }
  return g;
}

export function makeTree({ height = 4.6, spread = 1.6, seed = 1, trunkColor = '#6a5743', lush = 1 } = {}) {
  const g = new THREE.Group(); const rnd = mulberry32(seed);
  const trunkH = height * 0.52;
  const trunkMat = SM(trunkColor, { rough: 0.95 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.16, trunkH, 9), trunkMat);
  trunk.position.y = trunkH / 2; trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.2 + rnd();
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 1.1, 7), trunkMat);
    br.position.set(Math.cos(a) * 0.28, trunkH + 0.22, Math.sin(a) * 0.28);
    br.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); br.castShadow = true; g.add(br);
  }
  const cols = ['#3f6f3c', '#4f8045', '#5c8f4b', '#456f38', '#6a9a52'].map((c) => SM(c, { rough: 0.9 }));
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const cy = trunkH + 0.62;
  const blobs = 9;
  for (let i = 0; i < blobs; i++) {
    const a = (i / blobs) * Math.PI * 2 + rnd();
    const rr = i === 0 ? 0 : spread * (0.32 + 0.3 * rnd());
    const s = spread * (0.42 + 0.2 * rnd()) * (i === 0 ? 1.28 : 1) * lush;
    const m = new THREE.Mesh(geo, cols[Math.floor(rnd() * cols.length)]);
    m.position.set(Math.cos(a) * rr, cy + (i === 0 ? 0.3 : (rnd() - 0.35) * 0.6 * spread), Math.sin(a) * rr);
    m.scale.set(s, s * 0.82, s); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  return g;
}

// ---------- Mobiliário urbano ----------
export function makeBench() {
  const g = new THREE.Group();
  const wood = SM('#9a6a3d', { rough: 0.78 }), iron = SM('#263f38', { rough: 0.5, metal: 0.4 });
  for (let i = 0; i < 5; i++) part(g, new THREE.BoxGeometry(1.8, 0.04, 0.085), wood, 0, 0.45, -0.16 + i * 0.1);
  for (let i = 0; i < 4; i++) part(g, new THREE.BoxGeometry(1.8, 0.085, 0.04), wood, 0, 0.6 + i * 0.115, -0.27 - i * 0.035, { rx: 0.3 });
  for (const sx of [-0.78, 0.78]) {
    part(g, new THREE.BoxGeometry(0.06, 0.45, 0.06), iron, sx, 0.225, 0.2);
    part(g, new THREE.BoxGeometry(0.06, 0.45, 0.06), iron, sx, 0.225, -0.22);
    part(g, new THREE.BoxGeometry(0.06, 0.06, 0.5), iron, sx, 0.43, -0.01);
    part(g, new THREE.BoxGeometry(0.06, 0.6, 0.06), iron, sx, 0.66, -0.3, { rx: 0.26 });
    part(g, new THREE.BoxGeometry(0.07, 0.05, 0.52), iron, sx, 0.66, 0.0);
    part(g, new THREE.BoxGeometry(0.05, 0.2, 0.05), iron, sx, 0.56, 0.24);
  }
  return g;
}

export function makeLampPost() {
  const g = new THREE.Group();
  const green = SM('#1f3b35', { rough: 0.5, metal: 0.45 });
  part(g, new THREE.CylinderGeometry(0.2, 0.25, 0.35, 12), green, 0, 0.175, 0);
  part(g, new THREE.CylinderGeometry(0.13, 0.17, 0.35, 12), green, 0, 0.52, 0);
  part(g, new THREE.CylinderGeometry(0.06, 0.085, 3.7, 10), green, 0, 2.5, 0);
  part(g, new THREE.SphereGeometry(0.1, 10, 8), green, 0, 4.36, 0);
  // braço curvo para o lado da rua (-z)
  part(g, new THREE.CylinderGeometry(0.038, 0.045, 0.95, 8), green, 0, 4.5, -0.42, { rx: -1.35 });
  // lanterna
  part(g, new THREE.CylinderGeometry(0.11, 0.19, 0.3, 8), SM('#f7e6b5', { rough: 0.4, emissive: '#ffe9ad', ei: 0.12 }), 0, 4.34, -0.92, { cast: false });
  part(g, new THREE.ConeGeometry(0.24, 0.18, 8), green, 0, 4.58, -0.92);
  part(g, new THREE.SphereGeometry(0.05, 8, 6), green, 0, 4.68, -0.92);
  return g;
}

function tube(parent, a, b, r, mat) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  m.castShadow = true; parent.add(m); return m;
}

export function makeBicycle(color = '#2d7f9a', basket = true) {
  const g = new THREE.Group();
  const frame = SM(color, { rough: 0.4, metal: 0.35 }), dark = SM('#222628', { rough: 0.8 }), chrome = SM('#c3c7c8', { rough: 0.3, metal: 0.75 });
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  for (const wx of [-0.52, 0.52]) {
    part(g, new THREE.TorusGeometry(0.325, 0.032, 8, 24), dark, wx, 0.325, 0);
    part(g, new THREE.TorusGeometry(0.285, 0.014, 6, 22), chrome, wx, 0.325, 0, { cast: false });
    part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.11, 8), chrome, wx, 0.325, 0, { rx: Math.PI / 2, cast: false });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      tube(g, V(wx, 0.325, 0), V(wx + Math.cos(a) * 0.28, 0.325 + Math.sin(a) * 0.28, 0), 0.006, chrome);
    }
  }
  const bb = V(-0.04, 0.33), seatT = V(-0.17, 0.84), headT = V(0.37, 0.9), headB = V(0.42, 0.66);
  const rearA = V(-0.52, 0.325), frontA = V(0.52, 0.325);
  tube(g, rearA, bb, 0.022, frame); tube(g, bb, seatT, 0.024, frame); tube(g, rearA, seatT, 0.02, frame);
  tube(g, seatT, headT, 0.022, frame); tube(g, bb, headB, 0.026, frame); tube(g, headT, headB, 0.028, frame);
  tube(g, headB, frontA, 0.022, frame);
  tube(g, seatT, V(-0.19, 0.99), 0.018, chrome);
  part(g, new THREE.BoxGeometry(0.3, 0.06, 0.17), dark, -0.19, 1.0, 0);
  tube(g, headT, V(0.35, 1.06), 0.02, chrome);
  tube(g, V(0.35, 1.06, -0.26), V(0.35, 1.06, 0.26), 0.018, chrome);
  for (const sz of [-0.26, 0.26]) part(g, new THREE.CylinderGeometry(0.028, 0.028, 0.12, 8), dark, 0.35, 1.06, sz, { rx: Math.PI / 2 });
  // pedivela
  part(g, new THREE.CylinderGeometry(0.09, 0.09, 0.03, 14), chrome, -0.04, 0.33, 0.05, { rx: Math.PI / 2, cast: false });
  part(g, new THREE.BoxGeometry(0.3, 0.03, 0.025), dark, -0.04, 0.33, 0.09);
  if (basket) {
    const bk = SM('#b58a54', { rough: 0.85 });
    part(g, new THREE.BoxGeometry(0.32, 0.22, 0.32), bk, 0.62, 0.86, 0);
    part(g, new THREE.BoxGeometry(0.34, 0.035, 0.34), SM('#8f693c'), 0.62, 0.97, 0);
  }
  part(g, new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), dark, -0.2, 0.17, 0.15, { rx: 0.5, rz: 0.4 });
  return g;
}
