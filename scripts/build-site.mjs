// Monta _site/ (estático puro) para GitHub Pages / previews.
// Copia protótipos, docs e dados, e gera uma capa index.html com links.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, '_site');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const dir of ['prototypes', 'docs', 'data']) {
  const src = resolve(root, dir);
  if (existsSync(src)) cpSync(src, resolve(out, dir), { recursive: true });
}
if (existsSync(resolve(root, 'README.md'))) cpSync(resolve(root, 'README.md'), resolve(out, 'README.md'));

const html = `<!doctype html>
<html lang="pt-br">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>tinycity — protótipos</title>
<style>
  :root { --ink:#17322e; --cream:#f4ead6; --green:#0f4a40; --terra:#b5533a; }
  * { box-sizing:border-box; }
  body { margin:0; min-height:100vh; background:linear-gradient(180deg,#eef2f3,#c9d6dc);
    font-family:'DejaVu Sans', system-ui, -apple-system, Segoe UI, sans-serif; color:var(--ink);
    display:flex; justify-content:center; padding:44px 20px; }
  main { width:min(920px,100%); }
  .kicker { font-size:11px; letter-spacing:.16em; text-transform:uppercase; font-weight:800; color:#3c6a61; }
  h1 { font-family:Georgia, 'URW Bookman', serif; font-size:36px; margin:6px 0 8px; color:#123d35; letter-spacing:-.01em; }
  p { font-size:14px; line-height:1.55; color:rgba(23,50,46,.8); max-width:660px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:14px; margin-top:24px; }
  a.card { display:block; text-decoration:none; color:inherit; background:rgba(247,241,229,.92);
    border:1px solid rgba(15,74,64,.16); border-radius:16px; padding:18px 18px 16px;
    box-shadow:0 8px 24px rgba(20,40,38,.10); transition:transform .12s, box-shadow .12s; }
  a.card:hover { transform:translateY(-2px); box-shadow:0 12px 30px rgba(20,40,38,.16); }
  .card b { display:block; font-family:Georgia, serif; font-size:19px; color:#123d35; margin-bottom:5px; }
  .card span { font-size:12px; line-height:1.5; color:rgba(23,50,46,.72); }
  .tagline { margin-top:22px; font-size:11px; color:rgba(23,50,46,.56); }
</style>
</head>
<body>
<main>
  <div class="kicker">tinycity · protótipos de estética</div>
  <h1>Estudos de um jogo social 18+</h1>
  <p>Cidade costeira fictícia inspirada no Rio, estética tiny-realista HD, câmera diagonal fixa. Tudo aqui é protótipo de exploração — dados abertos para a forma, arte própria procedural.</p>
  <div class="grid">
    <a class="card" href="./prototypes/asset-lab.html"><b>Laboratório de assets</b><span>Pessoas, carros, cães e pombos reproduzíveis por look string, sob o contrato de estilo v1.0.</span></a>
    <a class="card" href="./prototypes/one-building.html"><b>Mercado Ondina</b><span>Um prédio real de Copacabana (OSM + DATA.RIO) em tiny-realista HD, com vizinhança e vida urbana.</span></a>
    <a class="card" href="./prototypes/tiny-street-real.html"><b>Rua real</b><span>Quarteirão anterior: 91 pegadas OSM extrudadas em 3D.</span></a>
    <a class="card" href="./docs/ASSETS.md"><b>Pipeline de assets</b><span>Repos do Habbo, Habbo × The Sims × Stardew × MiniWorld, contrato de estilo e look strings.</span></a>
    <a class="card" href="./docs/AESTHETIC.md"><b>Documento de estética</b><span>MiniWorld, pipeline do prédio real, limites honestos.</span></a>
  </div>
  <div class="tagline">git · ci valida o manifesto determinístico de assets antes do deploy</div>
</main>
</body>
</html>
`;
writeFileSync(resolve(out, 'index.html'), html);
console.log('site montado em', out);
