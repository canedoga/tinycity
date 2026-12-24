# Estética "tiny-realista HD" — estudo de um prédio real

Protótipo: [`prototypes/one-building.html`](../prototypes/one-building.html)
(resultado deste estudo — abrir no navegador).

![Habbo 30°](img/one-building-habbo.png)

> Este documento cobre **duas identidades visuais**: o **mundo** (prédios/rua/terreno —
> §1 em diante, "tiny-realista HD") e o **personagem** (§0, travado abaixo). São dois trilhos
> do mesmo contrato de câmera/luz/escala.

---

## 0. Identidade visual do PERSONAGEM (TRAVADO — 2026-12-24)

![referência do personagem](img/character-ref-v9.png)

![8 direções + face close-up](img/character-v9-directions.png)

O personagem é **render 3D cel-shaded assado em sprite**, no traço **SLYNYRD** (proporção
humana real, não chibi) com luz estilo **Sea of Stars**. Identidade aprovada pelo dono do
produto (referência `v9`, acima). Pipeline de referência preservada em
[`prototypes/forge-character-v9.py`](../prototypes/forge-character-v9.py).

**O que É:**
- **Proporção humana real** (~7 cabeças), anatomia definida — peitoral, cintura, quadril,
  panturrilha. Base: **Blender Studio CC0 Human Base Meshes** (`GEO-body_male_stylized`,
  ~12,5k verts, licença **CC0**). NÃO é chibi, NÃO é o boneco toy-low-poly.
- **Cel-shader de 8 tons** por material: produto escalar de 2 luzes (sol quente camera-esquerda
  + preenchimento frio) numa rampa de cor **constante** de 8 degraus. Dá definição muscular
  legível tanto de perto quanto de longe — é o que o jogador enxerga no Habbo.
- **Render:** Blender headless, Cycles, câmera **ortográfica** (`ortho_scale = altura × 1,12`),
  `samples = 1` sem antialiasing (borda nítida). **8 direções**, frame **148 × 240 px**.
- **Cabelo** = geometria offset dos vértices do crânio (segue a forma real, não esfera genérica).
  **Face** (olhos, sobrancelha, nariz, boca) e **óculos** compostos por cima.
- **Dress-up por camadas:** cada peça de roupa/acessório é um PNG de layer independente
  (vestir/despir peça a peça), recolorível por paleta/dye — modelo dress-up doll.

**O que NÃO é (becos já reprovados — não voltar):**
- ❌ Sprite pixel desenhado tipo "Jensen" (`sprite-viewer.html`) — **estética errada**, reprovado.
- ❌ Pixel-art codado à mão com primitivas (`pixelart-test.html`, "Caminho B") — reprovado ("merda").
- ❌ `makePerson` low-poly do diorama — é pedestre de fundo, não o personagem jogável.

**Como entra no mundo:** sprite assado composto como **billboard dentro da cena 3D** (modelo
HD-2D, ver §8.1) — personagem 2D, mundo/prédios 3D. Três níveis de zoom: rua (sprite pequeno),
interior (2–3× zoom), close-up/retrato (conversa, espelho, clínica, cirurgia plástica).

**Pendências da pipeline (não bloqueiam a identidade travada):**
- Pose é A-pose (braços ~30°); braços ao lado do corpo exigem armature.
- `forge-character-v9.py` depende do bundle Blender Studio (~49 MB, **não commitado** — baixar
  e apontar `BUNDLE`). É a pipeline de **referência**, ainda não ligada ao CI.
- Base ainda nua: camadas de roupa + 6 body types + tiers de face = próximos passos
  (ver `docs/DIRECTION.md` "Customização de personagem").

---

## 1. O que aprendemos com o MiniWorld

Referência analisada: `miniworld_sample.jpg` (imagem de uma cidade em miniatura
com aparência de maquete fotografada com lente tilt-shift).

O que **produz** a sensação de "miniatura" naquela imagem:

1. **Densidade de detalhe altíssima em escala pequena.** Não é o poligonizado que
   encanta: são centenas de janelas, ar-condicionados, caixas d'água, telhas
   individuais, carros, árvores, pessoas, fios, placas — cada objeto com
   variabilidade própria.
2. **Câmera aérea oblíqua, não 3D livre.** Um ângulo diagonal fixo (≈30–50° de
   elevação) dá a leitura de "maquete"; o cérebro aceita o exagero de escala
   porque não há paralaxe livre.
3. **Paleta terracota / creme / verde.** Telhado cerâmico quente, fachadas claras,
   vegetação saturada, asfalto escuro, calçada clara. O contraste vem de
   saturação seletiva, não de contorno.
4. **Luz direcional quente forte + sombras suaves e nítidas + oclusão ambiente.**
   O sol rasante cria sombras compridas que "esculpem" o relevo; a AO segura os
   cantos sem parecer desenho.
5. **Sem contorno cartoon.** A leitura é realista na textura e "brinquedo" na
   proporção. A caricatura está na escala e na organização, não no traço.
6. **Tilt-shift e gradação quente** no acabamento: desfoque suave em cima/embaixo,
   vinheta leve, contraste morno.

### Como o criador original fez (e por que não copiamos o método)

O MiniWorld foi gerado a partir de **Google Photorealistic 3D Tiles**, estilizados
offline / por frame da câmera com um **LoRA próprio**. Isso é ótimo como prova de
conceito visual, mas:

- não é licenciável como asset próprio (os tiles do Google têm termos restritivos);
- não é viável para jogo em tempo real com câmera livre a 60 FPS e milhares de
  jogadores no navegador;
- amarra a estética a um modelo treinado, não a um sistema editável de produção.

**O que fazemos no lugar:** copiamos os *princípios* (densidade, enquadramento,
paleta, luz, acabamento) e trocamos o *método* por um pipeline controlável:
dados abertos para a forma + arte procedural própria em alta definição + volumes
3D reais + IA 3D só em peças-herói pontuais.

---

## 2. O que já havia sido discutido (recap)

- **Forma dos dados abertos, arte toda própria.** OSM/DATA.RIO dão o esqueleto
  (pegada, altura, orientação, arruamento); textura, cor, vida e marca são nossos.
- **Kit modular + montagem procedural + overrides manuais.** Peças reutilizáveis
  (janela, varanda, AC, toldo, telha, calçada) montadas sobre a geometria real;
  prédios-herói recebem tratamento à mão.
- **IA 3D (Meshy/Tripo/Rodin) só para peças-herói seletivas**, nunca como fábrica
  de cidade inteira (custo, consistência, direito autoral).
- **Nunca "assar" tiles 3D do Google** como base de arte.
- **Arquitetura pública pode, marca não.** A forma de um edifício histórico é
  apropriável culturalmente; o nome/logotipo não. Por isso mercado, padaria e
  boteco são fictícios.
- **Cristo Redentor está protegido** (até pelo menos 2031) — o marco da cidade
  seria **"O Elo"**, teleférico/elevador original ligando orla e encosta.
- **Cidade fictícia "Baía Nova"** (nome ainda não travado), geografia inspirada
  no Rio: praia, encosta, centro histórico, zonas mais baratas e hinterlândia.
- **Jogo 18+, browser-first, multiplayer.** Three.js + Colyseus + PostgreSQL;
  v1 é uma sala compartilhada onde duas pessoas reais criam, decoram e mostram
  seu espaço. A estética precisa servir a esse loop, não a um modo campanha.

---

## 3. O caso real escolhido

| Dado | Valor |
|---|---|
| Origem | OSM way `1049103516` — "Supermarket Copacabana" (R. Barata Ribeiro, 502) |
| Pegada real | 45,2 m × 18,8 m (retângulo orientado) |
| Altura real | **36,17 m** — DATA.RIO, "Edificações (2013)", `cod_unico 1603386`, `cod_lote 870700`, `Tipo A103 - PROJECAO_1` |
| Leitura | Térreo comercial (4,3 m) + 11 pavimentos (2,56 m) + cobertura com casa de máquinas |
| Testada | 45,2 m na Rua Barata Ribeiro (fachada frontal, -z); lateral de 18,8 m no beco (+x) |

Nomes reais (rua pública, lote histórico) convivem com comércio **fictício**:
**Mercado Ondina** (mercado de bairro no térreo + 11 andares residenciais),
**Padaria Estrela** (vizinha de 2 pavimentos) e **Edifício Coral / Boteco Coral**
(vizinho de 3 pavimentos). A placa esmaltada na base registra a procedência:
`R. BARATA RIBEIRO, 502 · COPACABANA / Mercado Ondina — estudo de quadra — 36,17 m · OSM + DATA.RIO (2013)`.

---

## 4. Pipeline estético aplicado

### 4.1 Dado → forma

- Coordenadas locais: `x` ao longo da testada (0..45,2 m, da esquerda vista de
  quem está na calçada para o canto direito), `z` profundidade (0..18,8 m),
  fachada frontal em `z = 0` voltada para `-z`, lateral em `x = 45,2` voltada
  para `+x`.
- A câmera diagonal fica em `(+x, -z)` a azimute 45°: vemos a fachada frontal e
  a lateral do beco — exatamente as faces que definem a leitura de volume.
- Diorama: `x ∈ [-15, 70]`, frente na calçada oposta (`z ≈ -19,5`), fundo em
  `z ≈ 23`; corte de terreno (estrato) de `y = -2,6` até a calçada.

### 4.2 Texturas próprias (canvas 2D → textura GPU, ~72–80 px/m)

- **Fachadas do herói:** 10 bays frontais (4,52 m) e 4 laterais (4,7 m);
  térreo com vitrines ilustradas (mercearia em miniatura), entrada com porta de
  vidro, azulejo português no rodapé, letreiro verde "MERCADO ONDINA" com
  emblema, ghost signs envelhecidos, sujeira de chuva, rachaduras e manchas.
  Superior: azulejo claro, janelas com venezianas, cortinas, luzes acesas,
  varandas e varais.
- **Vizinhança:** Padaria Estrela (pêssego + creme, vitrines com pão, bolo e
  balcão, toldo listrado, venezianas verdes, varandas com roupa no varal);
  Edifício Coral (verde-água, bar aberto com prateleiras de garrafas, chopeiras,
  silhuetas de clientes, porta de enrolar com pichação, azulejo).
  **Laterais (+x) próprias** para os dois, com janelas, ar-condicionados,
  medidores, tubulação, cartaz de forró e letreiros fantasma.
- **Chão:** calçadão português em ondas (padrão procedural em canvas), asfalto
  com faixa dupla amarela, tracejado, setas, faixa de pedestres, bueiros,
  remendos e óleo. Calçadas e pista em slabs separados com guias.
- **Cobertura:** laje impermeabilizada com juntas, manchas, telhado cerâmico,
  deck de madeira, toldos, grade de AC, crate de madeira, estrato do solo.

### 4.3 Volume 3D real (não é só textura)

- **Herói:** corpo extrudado com 36,17 m; varandas 3D (laje, guarda-corpo, 17
  balaústres, vasos e folhagem, roupas no varal), peitoris, 26 caixas de
  ar-condicionado com grade, degraus e puxadores na entrada, toldos inclinados
  com sanefa, parapeito, casa de máquinas com telhado cerâmico, duas caixas
  d'água (fibra azul e aço), antenas, parabólicas, aquecedor solar, condensadoras
  extras, varal de cobertura, vasos.
- **Vizinhos:** volumes próprios (padaria 13,6×13,6×7,6 m; Coral 17,4×16,2×9,72 m),
  telhados de quatro águas, toldos listrados (creme/vermelho e creme/verde-água),
  varandas 3D nas fachadas frontal e lateral, ACs, chaminés, antenas, caixas
  d'água.
- **Rua:** 13 carros (hatch, sedan, SUV, táxis com letreiro), van de entrega
  "Mercado Ondina" com caixotes no bagageiro, moto com baú; ~20 pessoas
  miniaturizadas com poses, roupas e acessórios (avental, sacolas, mochila,
  celular, jornal, capacete, boné), criança com
  balão vermelho, cachorro caramelo na coleira, 10 pombos; feira com caixotes
  de laranja, manga, tomate, banana, melão, batata, couve, abacaxi e melancias;
  árvores, palmeiras no beco, bancos, postes, lixeiras, bicicletas, placas de
  rua, hidrante, lousa A-frame de oferta do dia.
- **Luz e câmera:** câmera ortográfica (sem distorção de perspectiva, leitura de
  maquete) com presets **Habbo 30°**, **Stardew 48°**, **Aérea 56°**; sol quente
  direcional com sombras suaves PCF 4096, luz de preenchimento fria, tone mapping
  ACES; pós-processamento com tilt-shift, gradação quente, contraste leve e
  vinheta.

### 4.4 Como navegar

- Arrastar = deslocar; scroll = zoom; teclas `1` `2` `3` = câmeras.
- Parâmetros de URL: `?cam=habbo|stardew|aerial`, `?focus=building`,
  `?zoom=2`, `?at=x,y,z` (enquadra um ponto), `?tilt=0`, `?pr=1` (modo leve).

---

## 5. Resultado

| | |
|---|---|
| ![Hero close](img/one-building-hero.png) | ![Fachada](img/one-building-storefront.png) |
| ![Boteco](img/one-building-boteco.png) | ![Padaria](img/one-building-padaria.png) |

O que o teste **provou**:

- Dá para chegar a uma leitura "tiny-realista HD" com **arte 100% própria e
  procedural** (canvas + geometria Three.js), sem nenhum asset de terceiros
  baixado e sem IA generativa — só a forma vem de dados abertos reais.
- O ângulo diagonal fixo é suficiente: 30° (Habbo) preserva fachada e sacadas;
  48° (Stardew) dá leitura de tabuleiro; 56° mostra o desenho urbano.
- A densidade de detalhe é o que carrega o encanto: vizinhos, feira, carros,
  pessoas, pomba, caramelo, lousa de giz, placa de rua, hidrante.
- O pipeline é **replicável**: cada novo prédio = uma textura procedural + uma
  lista de peças 3D sobre o footprint/altura reais.

## 6. Limites honestos (o que ainda não está resolvido)

1. **Textura pintada em canvas ≠ PBR completo.** Falta normal map / roughness map
   para reagir melhor à luz rasante; hoje o relevo vem dos volumes 3D e das
   sombras pintadas.
2. **Pessoas, árvores e carros estão no nível "brinquedo".** Coerente com a
   direção *tiny*, mas ainda são o item mais caricato — se o rumo for mais
   realista, precisam de mais variedade de silhueta e material.
3. **Um prédio de 36 m domina a miniatura.** Em zoom total ele esmaga os vizinhos
   de 2–3 pavimentos; a composição funciona, mas quarteirões inteiros vão exigir
   regras de agrupamento e níveis de zoom (diorama / rua / fachada).
4. **Tamanho real vs. leitura de jogo.** O estudo usa escala métrica real; para o
   jogo isométrico jogável, provavelmente vamos querer uma compressão vertical
   seletiva (prédios altos um pouco mais baixos) para manter a leitura de maquete.
5. **Performance.** Tudo é gerado no carregamento (canvas 2–8k + centenas de
   meshes). Em GPU real é rápido; ainda falta medir em celular e decidir atlas /
   instancing final.
6. **Dados de altura de 2013.** A altura é a do cadastro municipal; o prédio pode
   ter mudado. Para o jogo isso não importa — é ponto de partida, não censo.

## 7. Próximo passo de estética

- Levar o mesmo kit para **um quarteirão jogável**: 4–6 lotes com uma única câmera
  e um teste de loop social (andar, entrar, decorar) em cima da base real.
- Definir a **escala de jogo** (compressão vertical? 2,2 m por pavimento?) num
  teste A/B com o mesmo prédio.
- Produzir 3–4 variações de fachada residencial e 2 de comércio para o kit deixar
  de depender de overrides manuais por prédio.

> Antes disso, o trilho **reproduzível** (pessoas/carros/animais) foi isolado em
> [docs/ASSETS.md](ASSETS.md) e [prototypes/asset-lab.html](../prototypes/asset-lab.html):
> prédios seguem um a um (autoral), enquanto assets de sistema usam look strings
> determinísticas + contrato de estilo v1.0 + manifesto validado no CI.

## 8. Referências confirmadas além do MiniWorld (HD-2D, Tiny Glade, GTA)

Pesquisa de fontes feita em 2026-12-24 (Digital Foundry, Unreal Engine Spotlight, entrevistas
4Gamer/Famitsu, The Verge, Lexology, imprensa de carros). Essas três referências resolvem, com
fonte técnica real, exatamente a pergunta "como combinar sprite 2D com ambiente 3D real,
boa iluminação, água e proporções corretas" — que é o próximo passo depois da Fase 1.

### 8.1 HD-2D (Octopath Traveler, Square Enix/Acquire, Unreal Engine 4)

É a prova AAA do pipeline que estamos adotando: **personagens em sprite 2D dentro de um
ambiente 3D de verdade**, não um truque de pós-processamento. Confirmado por fonte técnica:

- **A luz do cenário 3D ilumina e sombreia os sprites de verdade.** Tochas/luzes pontuais
  projetam sombra com perspectiva correta sob os personagens 2D — não é uma sombra decalque
  fixa, é geometria 3D real recebendo um "cartão" sprite como se fosse um objeto físico.
  (Digital Foundry, Unreal Engine Spotlight)
- **Categorização de objetos por tamanho relativo ao personagem**, não tratamento uniforme:
  objetos **menores que o personagem** (frutas, potes, ferramentas) = sprite 2D plano puro;
  objetos **do mesmo tamanho** (barris, sacos, troncos) = **"2.5D"** — geometria 3D real mas
  sem face traseira (metade do custo, mesma leitura de luz); objetos **maiores** (prédios,
  paredes, móveis grandes) = 3D completo com textura pixelada. (Famitsu/4Gamer, entrevista com
  a equipe de arte)
- **Câmera com campo de visão estreito e perspectiva suavizada** deliberadamente, pra imitar a
  sensação "sem perspectiva" de jogo 2D antigo — perspectiva 3D padrão "quebrava" a leitura.
  Tilt-shift + profundidade de campo reforçam a sensação de miniatura/diorama (igual ao
  MiniWorld, por um caminho técnico diferente).
- **Água com shader "aquarela transparente"**: deixa o fundo se dissolver através da água com
  bordas difusas, dando sensação de pintura, não de reflexo PBR genérico. Referência direta
  para a nossa água de praia/baía.
- **Lição central deles, direto da entrevista:** "evoluir um pouco" o pixel art de referência
  (SNES-era) quebra a nostalgia — fica "antiquado" em vez de "clássico". A modernização certa
  está na **luz, câmera e pós-processamento**, nunca em deixar o sprite "um pouco mais
  detalhado que o original". Para nós: o sprite assado (avatar/carro) deve ser nítido e
  definido na sua própria resolução; é o ambiente 3D ao redor (prédio, rua, água, luz) que
  carrega o "upgrade" de produção.

**Mapeamento direto pro nosso pipeline:** avatares e veículos = sprite 2D (nossa forja,
Fase 1+); prédios, rua, água e vegetação de fundo = 3D real (kit já existente,
`kit-hero-3d.js`/`kit-neighbors.js`); itens do tamanho de um objeto de mão (garrafa, caixote,
banco) são candidatos a "2.5D" — meio-termo que já fazemos informalmente em parte do kit de
props, vale formalizar.

### 8.2 Tiny Glade (Pounce Light) — referência de qualidade pro cenário 3D

Bate com "tiny-realista" telha por telha: diorama miniatura em 3D real, iluminação global
suave ray-traced, paleta pastel quente, arquitetura procedural que se ajusta sozinha à vizinhança
(Digital Foundry, 80.lv). É 3D puro, não sprite — referência para o **tier de qualidade do
cenário** (prédios/terreno/água), não para avatares/carros.

### 8.3 Proporção carro × rua × prédio — regra a formalizar

O estudo do Mercado Ondina já usa escala métrica real (1 unidade = 1 m), mas a composição foi
feita objeto a objeto. Com sprites assados entrando no mesmo cenário 3D, a proporção precisa
virar **regra explícita e validada**, não resultado de "parecia certo":

- Largura de pista/faixa, largura de calçada e comprimento de carro devem ser fixados como
  constantes do contrato de estilo (`STYLE` em `prototypes/asset-spec.js`), do mesmo jeito que
  já fixamos altura de pessoa (1,68 m) e comprimento de carro (3,86–4,46 m).
  Falta adicionar: largura de pista, largura de calçada/meio-fio, altura de porta/vitrine do
  térreo (já temos 4,3 m de pé-direito comercial no Mercado Ondina — vale herdar como padrão).
- Lição do HD-2D (prototype inicial deles tinha "desconforto de escala" até ajustarem FOV e a
  categorização por tamanho, ver §8.1): testar a composição completa (pessoa + carro + rua +
  prédio) cedo, não só prédio sozinho — o próximo protótipo de quarteirão é o lugar certo pra
  validar isso visualmente antes de travar as constantes.

---

## Arquivos do protótipo

- `prototypes/one-building.html` — página, HUD.
- `prototypes/one-building.js` — cena, luz, câmeras, pós-processamento, base.
- `prototypes/kit-core.js` — constantes do herói, paleta, PRNG, canvas/Painter.
- `prototypes/kit-hero-textures.js` — texturas HD das fachadas do herói.
- `prototypes/kit-hero-3d.js` — volume e detalhes 3D do herói.
- `prototypes/kit-neighbors.js` — Padaria Estrela e Edifício Coral (texturas + 3D).
- `prototypes/kit-props-textures.js` — calçadão, asfalto, telhas, toldos, placa, etc.
- `prototypes/kit-vehicles.js` — carros, van, moto, capacete.
- `prototypes/kit-people.js` — pessoas, cachorro, pombos, árvores, postes, bancos, bicicletas.
- `prototypes/kit-context.js` — composição da cena urbana (feira, trânsito, moradores).
- `data/copacabana_block.json`, `data/datario_near_supermarket.json` — dados de origem.
