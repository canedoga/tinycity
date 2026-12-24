# Stack técnica

Decidida pela prioridade nº 1: **loop social zero-fricção** ("abre o link e tá dentro").
Isso elimina Godot/Unity como cliente (export web via WASM/WebGL pesado mata o zero-fricção).

| Camada | Escolha | Por quê |
|---|---|---|
| Engine 3D (cliente) | **Three.js** (decidido pelo dono do produto, 2026-12-24 — substitui a ambiguidade anterior com Babylon.js) | Já é o motor de todos os protótipos (`one-building.js`, `forge-person.js`, `city-block.js`); escolha de runtime, não muda a direção artística (proporções miniatura, personagens estilizados, câmera ortográfica isométrica — ver `docs/AESTHETIC.md`) |
| UI / telas | **React** | Padrão dos clientes Habbo modernos (Octane = React 19) |
| Linguagem | **TypeScript** em tudo | Tipos compartilhados cliente/servidor (economia, inventário, raros) |
| Multiplayer (tempo real) | **Colyseus** (Node.js) | Sala = espaço instanciado = a mecânica do Habbo que decidimos. Autoritativo, ~US$15/mês+, sem taxa por jogador |
| Banco | **PostgreSQL** | Conta, inventário, propriedade, economia, **raros com ID único numerado** (LTD) |
| Backend/auth | **Node.js** + gate **18+** | Mesmo TS; verificação de idade desde o início |
| Mobile | **Capacitor / PWA** | Empacota o mesmo cliente web, sem reescrever |
| Assets do mundo | **Kit procedural próprio** (asset-spec + look strings → snapshots GLB/atlas) + estilização própria; IA (Meshy/Rodin) só p/ peça-herói seletiva | Identidade própria + legalmente limpo; Kenney saiu do plano (ver docs/ASSETS.md) |
| Arte própria (alvo) | Prédios autorais um a um sobre forma real + família de sistema reproduzível (pessoas, carros, animais, props) | Identidade + consistência |
| Geografia real | **OpenStreetMap (Overpass)** footprint + **DATA.RIO** altura | Pipeline offline → cenas instanciadas |
| CDN de asset | Cloudflare R2 (ou similar) | GLB/texturas barato |
| Moderação | Filtro de chat + denúncia **desde o dia 1** | Lição do Habblet |

## Assets próprios (pergunta do usuário)
Separar **forma** de **arte**:
1. **Forma/volumetria** vem de dado aberto: footprint OSM + altura DATA.RIO (2,3M edificações do Rio
   com altura). Legalmente limpo. **NÃO** usar a malha fotorrealista do Google (licença proíbe assar como asset).
2. **Arte é 100% sua:** kit modular (fachadas/telhados/janelas/muros) no seu estilo, montado
   proceduralmente sobre as formas reais, com **override manual por prédio** onde quer caprichar.
3. **Marcos/landmarks:** fotogrametria das suas próprias fotos ou IA (Meshy/Rodin), editado no Blender.

## Pipeline de arte (forja de sprites)
Runtime: **Three.js** (não PixiJS), decidido pelo dono do produto em 2026-12-24 — ver
[docs/RENDERING.md](RENDERING.md) §6.

**Personagem jogável (travado):** render 3D cel-shaded assado em sprite — base-mesh Blender
Studio CC0 (`GEO-body_male_stylized`) + cel-shader de 8 tons, traço SLYNYRD, 8 direções,
148×240 px, composto como billboard dentro do mundo 3D (modelo HD-2D). Identidade visual em
[docs/AESTHETIC.md](AESTHETIC.md) §0; pipeline de referência em
`prototypes/forge-character-v9.py`. A forja antiga (`forge-person.js`, bake do `makePerson`
low-poly) continua no repo como ferramenta, mas **não** produz o avatar jogável — aquele
`makePerson` é o pedestre de fundo do diorama.
