# Pipeline de assets e consistência visual

> Laboratório executável: [`prototypes/asset-lab.html`](../prototypes/asset-lab.html)
> (abre no navegador; `?seed=502&manifest=1` mostra o manifesto).

![Laboratório de assets](img/asset-lab.png)

---

## 0. A decisão em uma frase

**Separar dois trilhos de arte** — e manter um contrato de estilo único para os dois:

| Trilho | O que entra | Como é produzido | Regra |
|---|---|---|---|
| **Sistema / reproduzível** | pessoas, carros, animais, vegetação, mobiliário, props de rua, itens de catálogo | gerador paramétrico + **look string** (identidade compacta) + paletas fechadas | mesma seed + mesma versão do gerador = mesmo asset, bit a bit |
| **Autoral / peça única** | prédios, marcos, interiores-herói, fachadas especiais | um a um, sobre forma real (OSM/DATA.RIO) + módulos do kit, com override manual | mesma câmera, luz, escala, paleta e densidade do contrato |

O prédio Mercado Ondina já provou o trilho autoral. Agora o laboratório prova o
trilho reproduzível com **pessoas, carros, cães e pombos**. Prédios continuam
**um a um** por enquanto: não precisamos de gerador de prédio nem de rua inteira
para validar a estética. Quando o loop social pedir quarteirão, aí sim decidimos
se vale montar um kit modular de quarteirão (fase 2).

---

## 1. O que os repositórios do Habbo ensinaram

Inspeção feita em 2026-12-24, somente leitura, para extrair **mecânica e arquitetura
de dados** — nunca arte, sprite, código ou nomenclatura de marca. Regra de
clean-room: ler → escrever a regra em prosa própria → implementar do zero.

| Repo | Licença | O que olhamos | Lição prática para nós |
|---|---|---|---|
| `billsonnn/nitro-renderer` | GPL-3.0 | `src/nitro/avatar/*`, `FigurePartSet`, `AvatarImagePartContainer`, `RoomGeometry`, `AvatarDirectionAngle` | Um avatar é **partes em slots + paleta + frames de ação**, não um modelo único. Slots como `bd, hd, hr, ha, fa, ch, wa, lg, sh, ri, pt` (`AvatarFigurePartType`), `hiddenLayers`, peças ordenadas por camada/índice. São 8 direções (`DIRECTION_TO_ANGLE = [45,90,135,180,225,270,315,0]`), chão iso 64×32 px no zoom-in, passo de ~500 ms por tile. |
| `duckietm/Octane` | GPL-3.0 | `src/hooks/avatar-editor/useFigureData.ts`, `components/avatar-editor/*` | O editor é **catálogo de conjuntos + paletas + looks salvos** (figure-set, palette-set, wardrobe, hot looks). A figure string é literalmente `tipo-setId-cor...` separada por ponto: `hr-828-31.hd-180-1.ch-220-66.lg-280-64.sh-290-80`. Fácil de guardar em coluna/JSON e reconstruir no cliente. |
| `duckietm/Polaris-Emulator` | GPL-3.0 | `rooms/pathfinding/*`, `RoomTile`, `StackHeightCode`, `items/interactions/*` | O **asset carrega metadados de gameplay**: footprint `xdim × ydim`, altura, `canstandon`, `cansiton`, `canlayon`, `canputstuffon`, estados múltiplos, bloqueio de empilhamento. O servidor é autoritativo e o pathfinding é A* 8-vizinhos. A arte não é só imagem: é registro de catálogo. |
| `habbo-cc/Habbo-Sky` | proprietário (AS3 + docs) — só referência | `docs/Asset-Pipeline/*`, `docs/Core-Systems/Avatar-System/*`, `HabboAvatarFigure.xml` | Confirma a hierarquia `SetType → FigurePartSet → FigurePart`, gênero `M/F/U`, paletas e níveis de clube. As bibliotecas de asset têm **manifesto com nome + aliases**, carregadas sob demanda e em cache — o catálogo aponta para um nome de asset, não para um arquivo solto. |
| `billsonnn/Arcturus-Community`, `ArachisH/Tanji`, `Holo5/nitro-docker` | GPL / sem licença clara | conferência | Secundários. Tanji só para inspecionar nosso próprio tráfego; não copiar scripts do nitro-docker. |

Dados oficiais que o audit do gamedata já tinha pinçado (2026-12-24):
**17.790** itens de quarto + **857** itens de parede no `furnidata`; **15** tipos de
conjunto e **3** paletas no `figuredata`; campos `xdim, ydim, height, canstandon,
cansiton, canlayon, canputstuffon, partcolors...`; `partcolors` é o precedente
direto de **variantes por paleta** (`{'color': ['#ffffff', '#F7EBBC']}`).

**O que não copiamos de jeito nenhum:** sprites, paletas hex exatas, nomes de
móveis/roupas, ícones, fontes, sons, logos, código GPL. O que copiamos é o
raciocínio de dados: **catálogo + slots + paletas + strings + manifesto + lazy load**.

---

## 2. Habbo × The Sims × Stardew Valley × MiniWorld

| Jogo | Câmera / ângulo | Unidade de asset | Motor de variedade | O que mantém a consistência | O que levamos |
|---|---|---|---|---|---|
| **Habbo** | isométrico 2:1 fixo, tile 64×32, 8 direções | registro de figure/furni + paleta + frames | slots de roupa, acessórios, cores por paleta; móveis com estados | grade estrita + atlas/manifesto + paleta indexada | **slots + look strings + catálogo** |
| **The Sims** | 3/4 fixo / dollhouse com paredes cortadas; grade de construção | malha + difusa/normal/specular + **swatches** + footprint/slots | recolorir/swatches sobre a mesma malha; combinações de peças; estados do objeto | catálogo pesquisável + footprint/slots + estado | **swatches, footprint, slots, estados** |
| **Stardew Valley** | 3/4 top-down, tile 16×16, personagem 16×32, 4 direções, 4 frames por direção, upscale 4× sem filtro | sprites desenhados à mão, célula fixa | paletas locais (3–4 tons por tecido/pele, 4–5 cabelo); troca de paleta por estação sem nova geometria | **grade, âncoras de pé idênticas, paleta curta, luz fixa, frames curtos com pausa** | **disciplina de grade, paleta e frame** |
| **MiniWorld** | aérea oblíqua de maquete | cena densa com centenas de objetos | densidade e variação de detalhe | câmera fixa + sol quente + sombras suaves + tilt-shift | **densidade, paleta terracota/creme/verde, luz** (princípios; método Google Tiles+LoRA não é usado) |

O que **Habbo e Stardew têm em comum** não é o pixel art: é a **câmera oblíqua
ortográfica sobre grade + âncora fixa + paleta curta + leitura de silhueta**.
Habbo acrescenta modularidade de dados (slots/paleta); Stardew acrescenta a
disciplina de poucos tons, pés sempre na mesma linha e ciclos de 4 frames com
pausas; The Sims acrescenta o **swatch** como cidadão de primeira classe e
slots de superfície. O nosso contrato junta os três.

---

## 3. Contrato de estilo v1.0 (`prototypes/asset-spec.js`)

Tudo abaixo vale para os dois trilhos. Os números vivem em `STYLE` e `PALETTES`,
e mudanças semânticas pedem bump de versão (`STYLE.version` / `lookVersion`).

- **Câmera canônica:** ortográfica, elevação **30°**, azimute **45°** (o "Habbo 30°").
  Vê a face frontal e a lateral direita. `48°` e `56°` são câmeras de
  apresentação/editor/teste, não a câmera do jogo. Assets precisam ler bem a 30°
  — se um dia houver rotação de câmera, aí entram 4/8 direções canônicas.
- **Escala:** 1 unidade = 1 metro; 1 tile de sala = 1 m; pessoa ≈ 1,68 m; carro
  3,86–4,46 m. Compressão vertical de prédios altos fica para um teste A/B
  separado; assets de sistema ficam em escala métrica.
- **Luz:** o mesmo rig do diorama — sol quente direcional + preenchimento frio +
  hemisférica + ACES. **Nada de luz direcional pintada na textura**; na textura
  vai albedo, sujeira e AO de contato. Sem contorno cartoon.
  **Lacuna de reprodutibilidade (achado de auditoria, 2026-12-24):** `STYLE.light`
  acima é só prosa — os números reais (cor/intensidade de cada luz, tonemapping,
  shadow bias/radius) vivem em código, não no contrato. Hoje estão consistentes
  entre os dois consumidores Three.js existentes: `one-building.js` (linhas 24–51)
  e `forge-person.js` (linhas 30–55) usam a mesma tripla — sol `#fff0d2` intensidade
  `2.55`, hemisférica `#daebf5`/`#c8a77e` intensidade `1.05`, preenchimento `#bfd8ea`
  intensidade `0.42`, `ACESFilmicToneMapping` exposure `1.06`, `PCFSoftShadowMap`.
  Frustum de sombra e `mapSize` diferem (72m/4096px no diorama vs. 3m/2048px no
  forge) por razão legítima de escala de cena, não por divergência.
  **Atualização (2026-12-24):** extraído em `prototypes/kit-lighting.js` — `STYLE.light`
  agora guarda essas cores/intensidades/tonemapping como dado real, não prosa (ver PR da
  fundação visual Three.js). `one-building.js` e `forge-person.js` foram refatorados para
  consumir o módulo compartilhado, com paridade visual verificada por screenshot
  antes/depois. Shadow bias/normalBias/radius/frustum/mapSize continuam fora do contrato
  de propósito — escalam com o tamanho da cena e já divergiam entre os dois arquivos
  antes da extração; ficam como parâmetro de cada chamada, não dado fixo.
- **Paleta fechada e indexada:** 6 tons de pele, 6 de cabelo, 10 de camisa, 8 de
  calça/saia, 4 de sapato, 6 de acento, 10 de pintura de carro, 5 de faixa, 4
  pelagens de cão, 4 de pombo. Índice é contrato: **só acrescenta no fim**.
  Cada material usa 3–5 tons com sombra deslocada em matiz.
- **Textura:** albedo com grão/umidade no mesmo pincel e densidade (64 px/m para
  sistema, 80 px/m para herói); aspereza por família de material.
- **Geometria e âncoras:** primitivas arredondadas de brinquedo, mas com
  material e detalhe realistas; pés/pneus em `y = 0`; frente canônica +x para
  carro/cão/pombo, +z para pessoa (girada para a câmera no laboratório). Cada
  asset tem `footprint`, `height`, `directions`, `flags` no registro de catálogo
  (herança Habbo/Sims), mesmo que o protótipo aún não use todos.
- **Animação:** clipes compartilhados por família; personagens pequenos com
  loops curtos em **6–10 fps em degraus**, com frame de contato segurado (lição
  Stardew) — não interpolar tudo suavemente como 3D moderno. Carros: rodas/idle;
  animais: idle de 2 frames.
- **Revisão:** toda família nova ou mudança de paleta passa por uma **folha de
  contato** (`asset-lab`) na câmera/luz canônica, com humano no meio para escala.
  O CI congela o hash do catálogo canônico (`data/asset_manifest.json`).

### 3.1 Look strings (identidade reproduzível)

Formato no estilo Habbo: prefixo do kind + versão + segmentos `tipo-valor-valor`.

| Kind | Exemplo real (seed 502) | Leitura |
|---|---|---|
| pessoa | `p1.v1.bd-2.hd-3.hr-bald-4.ch-short-6.lg-pants-2.sh-3.ri-paper-2.pt-walk` | corpo médio, pele 3, careca cabelo 4, camisa curta 6, calça 2, sapato 3, sacola papel acento 2, andando |
| carro | `car1.v1.k-suv.p-7.s-0` | SUV, pintura verde 7, sem faixa |
| carro | `car1.v1.k-taxi.p-4.s-0` | táxi com letreiro (pintura amarela fixa) |
| cão | `dog1.v1.co-2.cl-2.sc-2` | pelagem 2 (preta), coleira 2, escala 2 (1×) |
| pombo | `pig1.v1.co-3.sc-1` | pelagem 3 (areia), escala 1 |

- `id = FNV-1a(look)` em hex de 8 chars (ex.: `9aa83759`): curto para UI e
  debug; a string completa continua sendo a fonte de verdade.
- O **manifesto canônico** é o hash da lista `kind:look` — na seed 502:
  `0xfade00b6` (20 assets). Qualquer mudança de gerador/paleta/ordem muda o hash.
- `data/asset_manifest.json` está commitado; `npm run validate` refaz tudo e
  falha se divergir. Mudança intencional = bump de versão + `npm run manifest`.

### 3.2 Gerar vs. curar

O gerador sorteia combinações **válidas e variadas** a partir de uma seed; isso não
significa jogar toda combinação aleatória no jogo. O catálogo final deve ser
**curado como um único artista cuidaria** (Stardew): seeds/looks escolhidos
entram em `catalog/*.json`; o jogador customiza pelo catálogo de slots + paletas
(estilo editor do Habbo/Sims), salvando o look string no banco. Assim a
variedade é infinita para o servidor e sempre coerente visualmente.

---

## 4. Como a reprodução funciona de ponta a ponta

```
spec + seed ──► look string ──► decode ──► parâmetros do kit Three.js ──► snapshot assado
                                                  │                         (GLB + atlas + WebP)
                                                  ▼                         │
                                         data/asset_manifest.json          ▼
                                         (hash determinístico)        CDN (Cloudflare R2)
```

- **No protótipo** (`asset-lab.js`), o browser gera os assets ao vivo a partir do
  kit (`makePerson`, `makeCar`, `makeDog`, `makePigeon`) — ótimo para iterar arte.
- **Em produção**, o mesmo gerador roda **offline** (Node/worker) e assa snapshots
  versionados por hash; o cliente carrega GLB/atlas do CDN, não reconstrói arte a
  cada visita. O CI valida que o gerador reproduz o manifesto; snapshots e
  contact sheet ficam como artefatos de revisão.
- O **look string** continua sendo a identidade em banco: aparência de jogador,
  NPC persistente, frota de carros, pet — tudo reconstrói igual em qualquer
  máquina, ou resolve para o snapshot em cache pelo hash.

Commits/PRs de arte devem mostrar: (1) diff de `asset-spec.js`/paletas/gerador,
(2) manifest atualizado, (3) contact sheet renderizada (`asset-lab`), (4) validação
verde.

---

## 5. Por que prédios ficam um a um (por agora)

- O trilho autoral já funciona: Mercado Ondina + Padaria Estrela + Edifício Coral
  foram feitos à mão, sobre forma real, com arte procedural HD própria.
- Prédio é **identidade e narrativa** (o bar, a padaria, o mercado); não é
  commodity de catálogo como roupa/carro/animal. Forçar um gerador agora
  sacrificaria o detalhe que encantou.
- O que reaproveitamos nos prédios é o **contrato** (paleta, densidade, luz,
  módulos de toldo/telha/AC/varanda) e não um gerador aleatório.
- Quando o jogo pedir quarteirão, a decisão será: mais prédios autorais
  (poucos e marcantes) vs. kit modular para preenchimento (genérico) vs. IA 3D
  pontual em marcos. Isso é fase 2; não bloqueia o loop social agora.

---

## 6. O que está no repositório

- [`prototypes/asset-spec.js`](../prototypes/asset-spec.js) — contrato de estilo v1,
  paletas fechadas, geradores determinísticos, decoders e hash. Puro JS (roda no
  browser e no Node).
- [`prototypes/asset-lab.html`](../prototypes/asset-lab.html) +
  [`prototypes/asset-lab.js`](../prototypes/asset-lab.js) — folha de contato
  interativa: `?seed=502`, `?manifest=1`, botões de seed e manifesto.
- [`prototypes/kit-people.js`](../prototypes/kit-people.js) — `makePerson` já era
  parametrizável; `makeDog`/`makePigeon` ganharam opções de pelagem/coleira/escala
  mantendo os padrões antigos.
- [`data/asset_manifest.json`](../data/asset_manifest.json) — manifesto congelado
  da seed canônica 502 (20 assets, hash `fade00b6`).
- Scripts: `npm run validate`, `npm run manifest`, `npm run check`, `npm run build`
  (sem dependências; Node 22).
- Capturas: [`docs/img/asset-lab.png`](img/asset-lab.png),
  [`docs/img/asset-lab-manifest.png`](img/asset-lab-manifest.png).

**Links ao vivo (servidor local do protótipo):**
`http://100.107.99.28:8000/prototypes/asset-lab.html` ·
`?manifest=1` · `?seed=42`

---

## 7. Limites honestos / próximos passos

1. **Ainda é um laboratório de browser, não um pipeline de produção.** Falta o
   passo offline que assa GLB/atlas e publica no R2; o manifesto já está no lugar.
2. **Escopo: este doc é dos assets de SISTEMA reproduzíveis** (pedestres de fundo, carros,
   cães, pombos via look string). O **personagem jogável** (avatar) é outra pipeline, travada
   em [`docs/AESTHETIC.md`](AESTHETIC.md) §0: base-mesh Blender Studio CC0 + cel-shader de 8
   tons (traço SLYNYRD), assado em sprite 148×240 de 8 direções, com dress-up por camadas. Não
   confundir o `makePerson` low-poly (pedestre de fundo, aqui) com o avatar jogável (lá).
   Os pedestres de sistema são 3D articulados estáticos, não sprites nem rig com clipes; o
   próximo passo deles é congelar o rig + 6–8 clipes (stand/walk/sit/talk/phone/use) e decidir
   se o loop é 6–10 fps em degraus ou interpolação suave.
3. **Look strings cobrem aparência, não animação/LOD/colisão.** O registro de
   catálogo final precisa de `flags`, `footprint`, `height`, `directions`
   (herdado do Habbo/Sims) e variantes de material.
4. **Materiais ainda são cor sólida + sombreamento**, não PBR com mapas próprios.
   Para o tiny-realista HD, o próximo salto é albedo + normal/roughness leves por
   família (gesso, azulejo, madeira, tecido, metal, pele).
5. **Pouca variação de silhueta** em carros (4 tipos) e animais (1 cão, 1 pombo).
   A arquitetura aguenta; faltam peças de kit (hatch popular, picape, fusca-like,
   gato, pardal) e padrões de pelagem.

**Recomendação de próxima família a industrializar:** **pessoas** (é o centro do
jogo social e a maior alavanca de customização/negócio). Depois carros (swatches
+ variantes de carroceria), animais e por fim props de mobiliário do espaço
jogável. Prédios seguem um a um quando fizer sentido narrativo.
