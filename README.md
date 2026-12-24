# tinycity (nome de trabalho)

Jogo social multiplayer (estilo **Habbo + Sims**, 18+) numa cidade costeira fictícia
inspirada no Rio de Janeiro — cidade + praia + encosta + natureza, estética
**"tiny-realista"** (low-poly estilizado, sensação de maquete/tilt-shift).

> Nome de trabalho. A cidade/jogo ainda não tem nome final (candidatos: "Baía Nova",
> "Porto Lumiar"; o marco icônico proposto: **"O Elo"**, um teleférico que liga orla e encosta).
> A decisão "Rio-específico ou não" ainda está aberta — ver docs/DIRECTION.md.

## Estado atual
- Fase: **exploração / protótipo de estética**. Nada de produção ainda.
- **Estudo de prédio único (estética tiny-realista HD):** [prototypes/one-building.html](prototypes/one-building.html) — Mercado Ondina (R. Barata Ribeiro, 502): forma real OSM + altura DATA.RIO (36,17 m), arte procedural própria, câmera diagonal fixa (30°/48°/56°). Ver [docs/AESTHETIC.md](docs/AESTHETIC.md).
- Protótipo anterior de quarteirão: [prototypes/tiny-street-real.html](prototypes/tiny-street-real.html) (91 pegadas OSM reais) e [prototypes/tiny-street-procedural.html](prototypes/tiny-street-procedural.html).
- Próximo: quarteirão jogável com 4–6 lotes + teste de loop social sobre a mesma base.

## Docs
- [docs/AESTHETIC.md](docs/AESTHETIC.md) — aprendizados do MiniWorld, pipeline estético aplicado ao prédio real, limites e próximos passos.
- [docs/DIRECTION.md](docs/DIRECTION.md) — direção de design travada, core loop, o que foi cortado, riscos.
- [docs/STACK.md](docs/STACK.md) — stack técnica decidida.

## Estrutura
- `prototypes/` — provas de conceito abríveis no navegador.
- `client/` — cliente do jogo (Three.js/Babylon + React) — a construir.
- `server/` — servidor multiplayer (Colyseus/Node) — a construir.
- `assets/` — assets (Kenney CC0 + arte própria).
- `data/` — dados geográficos (footprints OSM, alturas DATA.RIO).
- `scripts/` — pipeline de dado (OSM → cena).
