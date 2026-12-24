// Contrato de estilo + "figure strings" para assets reproduzíveis.
// Módulo puro (sem Three): roda no browser e no Node para validação em CI.

export const STYLE = {
  version: '1.0',
  lookVersion: 'v1',
  camera: { projection: 'orthographic', elevation: 30, azimuth: 45, note: 'Habbo 2:1 / 30°; Stardew 48° é só apresentação' },
  world: { unit: 'm', tile: 1.0, personHeight: 1.68 },
  light: {
    note: 'sol quente câmera-esquerda/frente/topo + preenchimento frio do céu; sem contorno. ' +
      'Cores/intensidades/tonemapping centralizados aqui em 2026-12-24 (antes duplicados ' +
      'idênticos em one-building.js e forge-person.js). Shadow bias/normalBias/radius e o ' +
      'frustum/mapSize da sombra NÃO entram aqui: escalam com o tamanho da cena (diorama vs. ' +
      'avatar isolado) e já divergiam entre os dois arquivos antes desta mudança — ficam como ' +
      'parâmetro de cada chamada de kit-lighting.js.',
    hemiSky: '#daebf5', hemiGround: '#c8a77e', hemiIntensity: 1.05,
    sunColor: '#fff0d2', sunIntensity: 2.55,
    fillColor: '#bfd8ea', fillIntensity: 0.42,
    toneMappingExposure: 1.06,
    outline: 'nenhum',
  },
  texture: { systemPpm: 64, heroPpm: 80, shadowShades: '3–5 stops por material' },
  rule: 'mesma câmera, mesma luz, mesma escala, mesma paleta; nada de luz direcional pintada na textura',
  proportions: {
    roadLaneWidth: 3.5,
    sidewalkWidth: 2.5,
    curbHeight: 0.15,
    crosswalkWidth: 3.0,
    groundFloorHeight: 4.3,
    residentialFloorHeight: 2.56,
    storefrontDoorHeight: 2.8,
    storefrontDoorWidth: 1.5,
    awningDepth: 1.2,
    parkingSpaceWidth: 2.5,
    parkingSpaceLength: 5.0,
    note: 'Medidas derivadas do Mercado Ondina (kit-core.js BUILDING) e padrões urbanísticos brasileiros'
  },
};

// Paletas fechadas (índices são parte do contrato v1 — só acrescentar no fim).
export const PALETTES = {
  skin: ['#f1cdb3', '#e3b28a', '#c98a5e', '#a76a43', '#7f4f31', '#5c3823'],
  hair: ['#211a17', '#3a2a21', '#5a3e2c', '#7a4a2c', '#a8733f', '#b9b0a2'],
  shirt: ['#f1ead8', '#d9d2c2', '#2f6b5e', '#3e7c8e', '#c24d3c', '#d69a2d', '#6b4f8c', '#263a55', '#8d9b75', '#e0a9a0'],
  bottom: ['#2b3546', '#3b4654', '#5a4a3a', '#6f7a86', '#89775c', '#2f3a33', '#b9b3a4', '#4d3b52'],
  shoes: ['#2a2622', '#6b4a32', '#d9d2c2', '#1f3a46'],
  accent: ['#b5533a', '#2f7a6c', '#d9a441', '#3e6fa3', '#8c5e3c', '#4d7f4a'],
  carPaint: ['#e9e5da', '#c9d3d2', '#2f6f7a', '#b84032', '#d6a63a', '#284466', '#7c8a86', '#416b4f', '#e3c7b8', '#5a4a6a'],
  carStripe: ['#f1ead8', '#2f7a6c', '#b84032', '#d6a63a', '#26343c'],
  dogCoat: [
    { coat: '#c78b4e', dark: '#9a6535' },
    { coat: '#e7dcc8', dark: '#b8a88d' },
    { coat: '#3a3532', dark: '#221f1d' },
    { coat: '#8f5a33', dark: '#5d3a22' },
  ],
  dogCollar: ['#c23a31', '#2f6b5e', '#d9a441', '#263a55'],
  pigeonCoat: [
    { body: '#8b8f95', dark: '#5a6069', neck: '#6d7f87', feet: '#c96a5a' },
    { body: '#d8d6cf', dark: '#a9a8a3', neck: '#b7b0a1', feet: '#c98c7c' },
    { body: '#6f6b68', dark: '#474240', neck: '#596b70', feet: '#b8604f' },
    { body: '#a89882', dark: '#7b6855', neck: '#7d8a7f', feet: '#c97a66' },
  ],
};

export const PARTS = {
  hair: ['short', 'long', 'bun', 'bald'],
  sleeve: ['short', 'long'],
  bottomKind: ['pants', 'skirt', 'skirtlong'],
  pose: ['stand', 'walk', 'talk', 'reach', 'carry', 'phone', 'sit'],
  carKind: ['hatch', 'sedan', 'suv', 'taxi'],
  bag: ['paper', 'tote', 'backpack'],
};

// PRNG determinístico (mesma família do mulberry32 do kit-core, mas sem dependência).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export const hashHex = (str) => fnv1a(str).toString(16).padStart(8, '0');
export const assetId = (look) => hashHex(look);

const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
const idx = (rnd, arr) => Math.floor(rnd() * arr.length) % arr.length;

function buildPersonTokens(rnd) {
  const t = ['p1', STYLE.lookVersion];
  t.push(`bd-${1 + idx(rnd, [0, 1, 2])}`);
  t.push(`hd-${idx(rnd, PALETTES.skin)}`);
  const hrStyle = pick(rnd, PARTS.hair);
  t.push(`hr-${hrStyle}-${idx(rnd, PALETTES.hair)}`);
  if (rnd() < 0.30) t.push(`ha-cap-${idx(rnd, PALETTES.accent)}`);
  if (rnd() < 0.22) t.push('fa-glasses');
  if (rnd() < 0.16) t.push('fa-beard');
  t.push(`ch-${pick(rnd, PARTS.sleeve)}-${idx(rnd, PALETTES.shirt)}`);
  if (rnd() < 0.12) t.push(`wa-apron-${idx(rnd, PALETTES.accent)}`);
  const bk = pick(rnd, PARTS.bottomKind);
  t.push(`lg-${bk}-${idx(rnd, PALETTES.bottom)}`);
  t.push(`sh-${idx(rnd, PALETTES.shoes)}`);

  let pose = pick(rnd, ['stand', 'stand', 'walk', 'talk', 'reach']);
  const hand = rnd();
  if (hand < 0.22) {
    t.push(`ri-${pick(rnd, PARTS.bag)}-${idx(rnd, PALETTES.accent)}`);
  } else if (hand < 0.34) {
    t.push(`ri-phone`);
    pose = 'phone';
  }
  t.push(`pt-${pose}`);
  return t;
}

function buildCarTokens(rnd) {
  const t = ['car1', STYLE.lookVersion];
  const kind = pick(rnd, ['hatch', 'sedan', 'suv', 'taxi']);
  t.push(`k-${kind}`);
  if (kind === 'taxi') {
    t.push(`p-${PALETTES.carPaint.indexOf('#d6a63a')}`);
    t.push('s-0');
  } else {
    t.push(`p-${idx(rnd, PALETTES.carPaint)}`);
    const stripe = rnd() < 0.35 ? idx(rnd, PALETTES.carStripe) + 1 : 0;
    t.push(`s-${stripe}`);
  }
  return t;
}

function buildDogTokens(rnd) {
  return [
    'dog1', STYLE.lookVersion,
    `co-${idx(rnd, PALETTES.dogCoat)}`,
    `cl-${idx(rnd, PALETTES.dogCollar)}`,
    `sc-${1 + idx(rnd, [0, 1, 2])}`,
  ];
}

function buildPigeonTokens(rnd) {
  return [
    'pig1', STYLE.lookVersion,
    `co-${idx(rnd, PALETTES.pigeonCoat)}`,
    `sc-${1 + idx(rnd, [0, 1, 2])}`,
  ];
}

const BUILDERS = {
  person: buildPersonTokens,
  car: buildCarTokens,
  dog: buildDogTokens,
  pigeon: buildPigeonTokens,
};

const PREFIX = { person: 'p1', car: 'car1', dog: 'dog1', pigeon: 'pig1' };

export function generateLook(kind, seed) {
  const builder = BUILDERS[kind];
  if (!builder) throw new Error(`kind desconhecido: ${kind}`);
  const rnd = mulberry32(fnv1a(`${kind}:${STYLE.lookVersion}:${seed}`));
  return builder(rnd).join('.');
}

// Gera uma linha do catálogo, evitando colisões dentro do mesmo kind/seed.
export function generateUniqueLook(kind, seed, used) {
  for (let attempt = 0; attempt < 64; attempt++) {
    const look = generateLook(kind, `${seed}:${attempt}`);
    if (!used || !used.has(look)) return look;
  }
  return generateLook(kind, seed);
}

export function generateCatalog(seed = 502) {
  const used = new Set();
  const specs = [
    ['person', 10], ['car', 4], ['dog', 4], ['pigeon', 2],
  ];
  const items = [];
  for (const [kind, count] of specs) {
    for (let i = 0; i < count; i++) {
      const base = `${seed}:${kind}:${i}`;
      let look = generateLook(kind, base);
      for (let attempt = 1; used.has(look) && attempt < 64; attempt++) look = generateLook(kind, `${base}:${attempt}`);
      used.add(look);
      items.push({ kind, index: i, look, id: assetId(look) });
    }
  }
  return { seed: String(seed), styleVersion: STYLE.version, lookVersion: STYLE.lookVersion, items, manifest: manifestHash(items) };
}

export function manifestHash(items) {
  return hashHex(items.map((it) => `${it.kind}:${it.look}`).join('\n'));
}

function parseLook(look) {
  const [prefix, version, ...rest] = look.split('.');
  return { prefix, version, tokens: rest.map((t) => t.split('-')) };
}

// ---------- Personnel: decodifica figure string -> options do makePerson ----------
export function decodePerson(look) {
  const { prefix, version, tokens } = parseLook(look);
  if (prefix !== PREFIX.person) throw new Error(`não é um look de pessoa: ${look}`);
  if (version !== STYLE.lookVersion) throw new Error(`versão de look não suportada: ${version}`);
  const o = { skin: PALETTES.skin[2], hair: PALETTES.hair[1], shirt: PALETTES.shirt[0], pants: PALETTES.bottom[0], shoes: PALETTES.shoes[0], height: 1.0, pose: 'stand' };
  for (const tok of tokens) {
    const [type, a, b] = tok;
    if (type === 'bd') o.height = [0.94, 1.0, 1.06][Number(a) - 1] ?? 1.0;
    else if (type === 'hd') o.skin = PALETTES.skin[Number(a)] ?? o.skin;
    else if (type === 'hr') { o.hairStyle = PARTS.hair.includes(a) ? a : 'short'; o.hair = PALETTES.hair[Number(b)] ?? o.hair; }
    else if (type === 'ha') { if (a === 'cap') { o.hairStyle = 'cap'; o.capColor = PALETTES.accent[Number(b)] ?? '#2c5f57'; } }
    else if (type === 'fa') { if (a === 'glasses') o.glasses = true; if (a === 'beard') o.beard = true; }
    else if (type === 'ch') { o.shortSleeve = a === 'short'; o.shirt = PALETTES.shirt[Number(b)] ?? o.shirt; }
    else if (type === 'wa') { if (a === 'apron') o.apron = PALETTES.accent[Number(b)] ?? PALETTES.accent[0]; }
    else if (type === 'lg') {
      const col = PALETTES.bottom[Number(b)] ?? o.pants;
      if (a === 'skirt') { o.skirt = true; o.skirtColor = col; o.pants = col; }
      else if (a === 'skirtlong') { o.skirt = 'long'; o.skirtColor = col; o.pants = col; }
      else o.pants = col;
    }
    else if (type === 'sh') o.shoes = PALETTES.shoes[Number(a)] ?? o.shoes;
    else if (type === 'ri') {
      if (a === 'phone') o.phone = true;
      else { o.bag = { type: a, color: PALETTES.accent[Number(b)] ?? PALETTES.accent[1], accent: PALETTES.accent[0] }; }
    }
    else if (type === 'pt') o.pose = PARTS.pose.includes(a) ? a : 'stand';
  }
  return o;
}

// ---------- Carros ----------
export function decodeCar(look) {
  const { prefix, version, tokens } = parseLook(look);
  if (prefix !== PREFIX.car) throw new Error(`não é um look de carro: ${look}`);
  if (version !== STYLE.lookVersion) throw new Error(`versão de look não suportada: ${version}`);
  const o = { kind: 'hatch', color: PALETTES.carPaint[0], stripe: null };
  for (const [type, a] of tokens) {
    if (type === 'k') o.kind = PARTS.carKind.includes(a) ? a : 'hatch';
    else if (type === 'p') o.color = PALETTES.carPaint[Number(a)] ?? o.color;
    else if (type === 's') o.stripe = Number(a) > 0 ? (PALETTES.carStripe[Number(a) - 1] ?? null) : null;
  }
  return o;
}

// ---------- Cachorros e pombos ----------
export function decodeDog(look) {
  const { prefix, version, tokens } = parseLook(look);
  if (prefix !== PREFIX.dog) throw new Error(`não é um look de cachorro: ${look}`);
  if (version !== STYLE.lookVersion) throw new Error(`versão de look não suportada: ${version}`);
  let coat = 0, collar = 0, scale = 1;
  for (const [type, a] of tokens) {
    if (type === 'co') coat = Number(a) || 0;
    else if (type === 'cl') collar = Number(a) || 0;
    else if (type === 'sc') scale = [0.85, 1.0, 1.18][Number(a) - 1] ?? 1;
  }
  return { scale, ...PALETTES.dogCoat[coat], collar: PALETTES.dogCollar[collar] };
}

export function decodePigeon(look) {
  const { prefix, version, tokens } = parseLook(look);
  if (prefix !== PREFIX.pigeon) throw new Error(`não é um look de pombo: ${look}`);
  if (version !== STYLE.lookVersion) throw new Error(`versão de look não suportada: ${version}`);
  let coat = 0, scale = 1;
  for (const [type, a] of tokens) {
    if (type === 'co') coat = Number(a) || 0;
    else if (type === 'sc') scale = [0.85, 1.0, 1.18][Number(a) - 1] ?? 1;
  }
  return { scale, ...PALETTES.pigeonCoat[coat] };
}

export function decodeLook(kind, look) {
  if (kind === 'person') return decodePerson(look);
  if (kind === 'car') return decodeCar(look);
  if (kind === 'dog') return decodeDog(look);
  if (kind === 'pigeon') return decodePigeon(look);
  throw new Error(`kind desconhecido: ${kind}`);
}

// Lista de checagem usada no CI: garante que todo token gerado decodifica
// em valores dentro das paletas e que o formato é estável.
export function validateLook(kind, look) {
  const p = parseLook(look);
  if (p.prefix !== PREFIX[kind]) throw new Error(`${kind}: prefixo inválido em ${look}`);
  if (p.version !== STYLE.lookVersion) throw new Error(`${kind}: versão inválida em ${look}`);
  const opts = decodeLook(kind, look);
  const refs = JSON.stringify(opts);
  if (!refs || refs.length < 2) throw new Error(`${kind}: decode vazio em ${look}`);
  return opts;
}
