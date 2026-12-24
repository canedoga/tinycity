// Valida o pipeline de assets reproduzíveis e o manifesto congelado da seed canônica.
// Uso: node scripts/validate-assets.mjs [--write]
// Em CI roda sem --write: falha se o gerador ou as paletas mudarem o manifesto sem bump de versão.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  STYLE, generateCatalog, generateLook, generateUniqueLook, validateLook, assetId, hashHex,
} from '../prototypes/asset-spec.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = resolve(root, 'data/asset_manifest.json');
const write = process.argv.includes('--write');
const CANONICAL_SEED = 502;

// 1. determinismo: mesma seed -> mesmo catálogo, executando duas vezes
const a = generateCatalog(CANONICAL_SEED);
const b = generateCatalog(CANONICAL_SEED);
if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error('catálogo não é determinístico para a mesma seed');
if (a.manifest !== hashHex(a.items.map((it) => `${it.kind}:${it.look}`).join('\n'))) throw new Error('manifest inconsistente');

// 2. formato/decodificação: 200 seeds por kind, todas as looks válidas e únicas na linha
const kinds = ['person', 'car', 'dog', 'pigeon'];
for (const kind of kinds) {
  const used = new Set();
  for (let s = 0; s < 200; s++) {
    const look = generateUniqueLook(kind, `check-${s}`, used);
    validateLook(kind, look);
    if (look !== generateLook(kind, `check-${s}`) && !used.has(look)) { /* colisão rara resolvida por retry */ }
    used.add(look);
    if (assetId(look) !== hashHex(look) || !/^[0-9a-f]{8}$/.test(assetId(look))) throw new Error(`assetId inválido: ${look}`);
  }
}

// 3. seed canônica: 20 assets únicos
if (a.items.length !== 20) throw new Error(`esperado 20 assets, veio ${a.items.length}`);
if (new Set(a.items.map((it) => it.look)).size !== a.items.length) throw new Error('looks duplicadas na seed canônica');

const frozen = {
  styleVersion: STYLE.version,
  lookVersion: STYLE.lookVersion,
  seed: String(CANONICAL_SEED),
  manifest: a.manifest,
  assets: a.items.map((it) => ({ kind: it.kind, look: it.look, id: it.id })),
};

if (write) {
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(frozen, null, 2) + '\n');
  console.log(`manifesto escrito: ${manifestPath} (0x${a.manifest})`);
} else {
  if (!existsSync(manifestPath)) throw new Error(`manifesto ausente: rode "npm run manifest" e commite data/asset_manifest.json`);
  const onDisk = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (onDisk.manifest !== frozen.manifest || JSON.stringify(onDisk.assets) !== JSON.stringify(frozen.assets)) {
    throw new Error(
      `manifesto divergente (em disco 0x${onDisk.manifest}, gerado 0x${frozen.manifest}).\n` +
      `Se a mudança de arte/paleta/gerador foi intencional: suba STYLE.version/lookVersion e rode "npm run manifest".`
    );
  }
  console.log(`OK: ${a.items.length} assets · ${kinds.length} famílias · 800 looks validados · seed ${CANONICAL_SEED} · manifest 0x${a.manifest}`);
}
