// Checagem de sintaxe dos módulos do protótipo (sem browser, sem dependências).
import { readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dirs = ['prototypes', 'scripts'];
let failed = 0;
for (const dir of dirs) {
  for (const name of readdirSync(join(root, dir)).filter((f) => /\.(m?js)$/.test(f)).sort()) {
    const file = join(root, dir, name);
    const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (r.status !== 0) {
      failed++;
      console.error(`FALHOU ${dir}/${name}\n${r.stderr}`);
    }
  }
}
if (failed) process.exit(1);
console.log('OK: sintaxe de prototypes/ e scripts/');
