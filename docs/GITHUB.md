# Repositório separado, PRs e GitHub Actions

Decisão: o projeto do jogo vive em um **repositório próprio** (`tinycity`, nome de
trabalho), separado de `canedoga/cptunado`. O `cptunado` não é tocado; o repo do
jogo já tem histórico Git local com os protótipos e docs.

## 1. Criar o repositório e fazer o primeiro push

O repo local está em `/home/proc-work/tinycity` (sem remote). Com `gh` autenticado
como `canedoga`:

```bash
gh repo create canedoga/tinycity \
  --public \
  --source=/home/proc-work/tinycity \
  --remote=origin \
  --push
```

- Use `--private` se quiser revisar antes de abrir.
- Depois do primeiro push, ative o Pages em **Settings → Pages → Source =
  GitHub Actions** (ou via API: `gh api -X POST repos/canedoga/tinycity/pages -f
  build_type=workflow`).
- O site fica em `https://canedoga.github.io/tinycity/`; os protótipos em
  `/prototypes/one-building.html` e `/prototypes/asset-lab.html`.

O servidor local em `http://100.107.99.28:8000` é só para iteração rápida;
não é o deploy.

## 2. Fluxo de branches e PRs (mesmo sozinho)

`main` é o tronco sempre verde; mudanças de estética/asset entram por branch curta
e PR — o PR é onde o **CI + contact sheet + preview** viram revisão visual.

```bash
git switch main && git pull --ff-only
git switch -c feat/asset-people-rig
# ... edita, roda local ...
npm run manifest   # só quando a mudança de arte é intencional
npm run ci         # validate + check + build local
git add -A && git commit -m "feat(assets): rig e clipes de pessoa"
git push -u origin feat/asset-people-rig
gh pr create --fill --base main
gh pr checks --watch
```

- Revisar no navegador: `gh pr view --web`; preview automático se Cloudflare Pages
  estiver ligado (ver §5).
- Merge: `gh pr merge --squash --delete-branch`.
- **Proteção de `main`**: exigir PR + check `validate-and-build` verde (Settings →
  Branches → protection rules). Evita arte quebrada direto na produção.

Se um dia houver mais de uma pessoa no projeto, o mesmo fluxo serve; PRs de arte
podem pedir revisão humana do contact sheet anexado como artifact.

## 3. O que já está no repo

| Arquivo | O que faz |
|---|---|
| `.github/workflows/ci.yml` | Em todo **PR** e push em `main`: `npm run validate` (manifesto determinístico), `npm run check` (sintaxe), `npm run build` (`_site/`), upload do site como artifact `tinycity-site` por 14 dias. |
| `.github/workflows/pages.yml` | Em push em `main` (ou manual): valida assets, monta `_site/`, publica no **GitHub Pages** com `actions/deploy-pages`. |
| `scripts/validate-assets.mjs` | Gera 200 looks × 4 famílias (800), valida formato/decoders, checa determinismo e compara o catálogo da seed 502 com `data/asset_manifest.json`. |
| `scripts/check-syntax.mjs` | `node --check` em `prototypes/*.js` e `scripts/*.mjs`. |
| `scripts/build-site.mjs` | Copia `prototypes/`, `docs/`, `data/` e gera uma capa `_site/index.html`. Sem bundler, sem dependências. |
| `package.json` | Scripts `validate`, `manifest`, `check`, `build`, `ci`; `"type": "module"`. |

Nada de `npm install` no CI: o projeto não tem dependências Node (Three.js vem
por importmap do CDN no browser). Quando entrar um bundler (Vite), é só adicionar
`npm ci && npm run build` no workflow.

## 4. O que o CI protege (e o que ainda não protege)

Protege hoje:
- **Reprodutibilidade:** se alguém mexer numa paleta, no gerador ou na ordem dos
  tokens sem atualizar `data/asset_manifest.json`/versão, o check quebra.
- **Sintaxe** dos módulos do browser/Node.
- **Site estático** sempre montável e artefato disponível para baixar.

Ainda não protege (próximos incrementos baratos):
- **Screenshot de regressão visual** do `asset-lab` e do `one-building`:
  rodar headless Chrome (SwiftShader) no CI, gerar PNG e comparar com baseline ou
  publicar como artifact do PR. No SwiftShader é lento (~20–40 s por render), mas
  cabe em runner Linux; dá para rodar só em PR com label `visual` ou num job
  separado/noturno.
- **Lint/TypeScript:** o protótipo é JS puro; quando virar app Vite+TS, entra
  `tsc --noEmit` + ESLint + Vitest.
- **Preview por PR:** GitHub Pages é um ambiente só (produção). Ver §5.

## 5. Preview por PR: opções

1. **Cloudflare Pages (recomendado para o próximo passo)** — conecta o repo
   GitHub, build command `node scripts/build-site.mjs`, output `_site`. Cada PR
   ganha URL de preview automática e o merge em `main` vai para produção; depois
   o mesmo provedor serve os assets pesados via **R2**. Actions continua cuidando
   de validação/contact sheet. Free tier suficiente para o protótipo.
2. **Vercel** — mesmo modelo (preview por PR + produção), também com CDN de
   assets; escolher um dos dois e não duplicar.
3. **Só artifact do Actions** — sem infra nova: baixar `tinycity-site.zip` em
   `gh run download` e abrir local; serve para revisão, não para link clicável.
4. **Ação de preview em branch `gh-pages`** (ex.: `pr-preview-action`) — funciona
   no GitHub Pages, mas cria branches/commits de preview; menos limpo que
   Cloudflare/Vercel.

Quando o asset pipeline assar GLB/atlas offline, o passo de publicação vai para o
CI com secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) e `wrangler r2
object put`; nenhum secret vai para o repo. O `asset-lab` continua sendo a folha
de contato de revisão.

## 6. Roteiro prático de uma mudança de arte

1. Branch `feat/...`; edita `asset-spec.js` (paleta/partes/versão) e/ou kit.
2. `npm run manifest` gera `data/asset_manifest.json` novo.
3. Local: `npm run ci`; abrir `asset-lab.html?seed=502&manifest=1` e olhar a
   folha de contato (e `one-building.html` se tocou no kit compartilhado).
4. Commit com mensagem descritiva; PR; CI verde.
5. Revisão do contact sheet/preview; merge squash → Pages atualiza `main`.
