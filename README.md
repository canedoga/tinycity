# tinycity (nome de trabalho)

Jogo social multiplayer (estilo **Habbo + Sims**, 18+) numa cidade costeira fictícia
inspirada no Rio de Janeiro — cidade + praia + encosta + natureza, estética
**"tiny-realista"** (low-poly estilizado, sensação de maquete/tilt-shift).

> Nome de trabalho. A cidade/jogo ainda não tem nome final (candidatos: "Baía Nova",
> "Porto Lumiar"; o marco icônico proposto: **"O Elo"**, um teleférico que liga orla e encosta).
> A decisão "Rio-específico ou não" ainda está aberta — ver docs/DIRECTION.md.

## Estado atual
- Fase: **exploração / protótipo de estética e pipeline de assets**. Nada de produção ainda.
- **Laboratório de assets reproduzíveis:** [prototypes/asset-lab.html](prototypes/asset-lab.html) — pessoas, carros, cães e pombos gerados por **look string** determinística sob o contrato de estilo v1.0 (câmera Habbo 30°/az 45°). Ver [docs/ASSETS.md](docs/ASSETS.md).
- **Estudo de prédio único (estética tiny-realista HD):** [prototypes/one-building.html](prototypes/one-building.html) — Mercado Ondina (R. Barata Ribeiro, 502): forma real OSM + altura DATA.RIO (36,17 m), arte procedural própria, câmera diagonal fixa (30°/48°/56°). Ver [docs/AESTHETIC.md](docs/AESTHETIC.md).
- Protótipo anterior de quarteirão: [prototypes/tiny-street-real.html](prototypes/tiny-street-real.html) (91 pegadas OSM reais) e [prototypes/tiny-street-procedural.html](prototypes/tiny-street-procedural.html).
- Próximo: industrializar a família **pessoas** (rig + clipes + catálogo curado) e validar snapshot offline/CI.

## Para agentes
- [AGENTS.md](AGENTS.md) — contrato operacional: contexto, autonomia, qualidade, entrega. Leia antes de implementar.

## Docs
- [docs/RENDERING.md](docs/RENDERING.md) — o que está de fato confirmado (por fonte) sobre renderização do Habbo, Stardew e escala de servidor; correção de uma hipótese anterior; decisão de pipeline; questão em aberto (PixiJS vs. sprite-em-cena-3D) ainda não resolvida.
- [docs/BUSINESSES.md](docs/BUSINESSES.md) — qualquer quarto pode virar negócio: furni por vertical, bots pra tirar o peso de operar, e o loop social que isso destrava.
- [docs/ASSETS.md](docs/ASSETS.md) — o que os repos do Habbo ensinaram, Habbo × The Sims × Stardew × MiniWorld, contrato de estilo, look strings reproduzíveis, pipeline e limites.
- [docs/AESTHETIC.md](docs/AESTHETIC.md) — identidade visual: **§0 personagem (travado — render 3D cel-shaded assado em sprite, traço SLYNYRD)** + mundo (prédio real tiny-realista HD), limites e próximos passos.
- [docs/GITHUB.md](docs/GITHUB.md) — repositório separado, fluxo de PRs e GitHub Actions (CI + Pages + previews).
- [docs/DIRECTION.md](docs/DIRECTION.md) — direção de design travada, core loop, o que foi cortado, riscos.
- [docs/STACK.md](docs/STACK.md) — stack técnica decidida.

## Estrutura
- `prototypes/` — provas de conceito abríveis no navegador.
- `client/` — cliente do jogo (Three.js/Babylon + React) — a construir.
- `server/` — servidor multiplayer (Colyseus/Node) — a construir.
- `assets/` — snapshots/atlas de arte própria (a construir; por enquanto o kit procedural vive em `prototypes/`).
- `data/` — dados geográficos (footprints OSM, alturas DATA.RIO) + `asset_manifest.json`.
- `scripts/` — pipeline de dado (OSM → cena), validação de assets e build do site.
- `.github/workflows/` — CI e deploy GitHub Pages.
