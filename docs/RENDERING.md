# Renderização: o que as fontes realmente confirmam

> Pesquisa de fontes feita por dois subagents (DeepSeek V4.1 Flash 1214, variant high),
> 2026-12-24. Relatórios completos, com todas as URLs e a tabela de confiança, em
> [data/research/research-habbo-rendering.md](../data/research/research-habbo-rendering.md)
> e [data/research/research-stardew-scale.md](../data/research/research-stardew-scale.md).
>
> Metodologia: cada afirmação abaixo só entra se tiver fonte com URL verificada.
> "INCERTO" é usado explicitamente quando nenhuma fonte primária/institucional foi
> encontrada — não preenchemos a lacuna com suposição.

## 1. Correção de uma afirmação anterior

Nesta conversa eu havia dito, como fato, que o Habbo "gera visuais por 3D pré-renderizado
em sprite sheets". **Isso não tem fonte confirmada.** O que está de fato comprovado por
código-fonte (três gerações de cliente: Shockwave decompilado, HTML5 oficial via mirror
comunitário, Nitro comunitário):

- O runtime é **100% composição de bitmaps 2D** ordenados por profundidade. Nenhuma
  rasterização de geometria 3D acontece por frame.
- Partes de avatar/furni são recoloridas em runtime (`ColorTransform`/tint; paleta indexada
  `usesPalette` como caminho alternativo).
- **Não há fonte alguma** (GDC Vault, blog de engenharia, entrevista) confirmando que a arte
  *original* foi modelada em 3D e pré-renderizada. A hipótese mais simples e sem contradição
  é que era pixel art 2D desenhada à mão — padrão da indústria em 2000.

Isso **não muda a nossa decisão técnica**, que nunca dependeu de imitar o pipeline de
produção do Habbo. Muda o que podemos afirmar sobre ele: sabemos como ele **renderiza**
(sprites 2D), não sabemos como a arte dele foi **feita**.

## 2. O que está confirmado, por fonte

### 2.1 Renderização (código, alta confiança)

| Fato | Fonte |
|---|---|
| Ordenação por profundidade: `z = 1000*(x+y+1) + offZ` (Shockwave); offsets `1000`/`1000.1`/`1000.5` (piso/parede) no HTML5 e no Nitro | `Quackster/habbo_src` (decompilação comunitária de DCR oficial), `habbolab/openclient` (mirror), `billsonnn/nitro-renderer` |
| Projeção isométrica fixa: câmera `(-135°, 30°, 0)` nos dois clientes modernos; fator de escala `√(1/2)/√(3/4)` | `openclient` `RoomGeometry.js`, `nitro-renderer` |
| Avatar = partes recoloridas via `ColorTransform`/tint por camada, com paleta indexada (`usesPalette`, índice no canal verde) como mecanismo alternativo, não universal | `openclient` `AvatarImageCache.js`, `GraphicAssetPalette.js`; `nitro-renderer` equivalente |
| `figuredata`: paletas com `palette id` + cores hex, `settype`/`paletteid`, `part colorable/colorindex` | `openclient` `figuredata_new.xml` |
| Assets carregados sob demanda, com purge de cache após inatividade (`UNUSED_CONTENT_PURGE_DELAY_MS = 20s` no HTML5) | `openclient` `RoomContentLoader.js` |
| Nenhum formato de modelo 3D (glb/fbx/obj/...) existe nos 3.848 arquivos de asset do mirror HTML5 — só PNG/XML/TXT/JSON/MP3/TTF | contagem direta no repo `openclient` |

### 2.2 Servidor (única fonte histórica, 2001-2002)

A única fonte sobre arquitetura de servidor é a página arquivada do **FUSE Light** (tecnologia
original da Sulake, pré-Habbo): servidor Java puro, protocolo texto, banco relacional,
mensagens sempre mediadas pelo servidor (sem P2P), GPL, "melhor escalabilidade que o
Macromedia Multiuser Server". **Não há nenhuma fonte sobre a arquitetura atual, número de
usuários por sala, ou como o Habbo distribui milhões de salas entre processos.** Os números
de CCU que citei antes (~800k pico 2012) vêm de alegações de imprensa/Sulake, não de
documentação técnica — devem ser tratados como ordem de grandeza, não benchmark.

### 2.3 Por que isso ainda valida nossa estratégia

A conclusão de engenharia sobrevive mesmo sem a origem 3D confirmada:
**compor bitmaps 2D ordenados por profundidade é mais barato que rasterizar 3D por frame**,
e é isso que o código do Habbo (em qualquer geração) faz. O caminho de produção que
propomos — **gerar os bitmaps a partir de modelos 3D (nossa forja)** — é validado
independentemente por uma fonte primária e detalhada: o artigo técnico de Thomas Vasseur
(Motion Twin) sobre **Dead Cells**, que descreve exatamente esse pipeline (model 3D →
render offline sem antialiasing → PNG por frame + normal map → shader toon).

## 3. Stardew / cozy / escala — achados confirmados (ver relatório completo)

- **"Cozy"** como categoria de design (Project Horseshoe / Daniel Cook, 2018, fonte primária):
  paleta quente sem alto contraste, luz de origem clara com sombras suaves, materiais
  naturais, espaços íntimos, contraste com um exterior menos confortável.
- Eric Barone (entrevista NPR 2025, primária): inspiração rural/noroeste-dos-EUA, tons de
  terra, ritmo deliberadamente "menos hiperestimulante".
- **PixiJS v8** (blog oficial, institucional): benchmark sintético Bunnymark com 100 mil
  sprites — ~15ms CPU / ~2ms GPU no pior caso ("todos se movendo"). Suporta batching de até
  16 texturas por draw call.
- **Colyseus** (docs oficiais): cada sala pertence a um processo; escala horizontal exige
  Redis (`RedisPresence` + `RedisDriver`); FAQ estima 1.000–2.000 conexões concorrentes por
  1 vCPU/1GB para "jogos simples" — não é benchmark de jogo social com estado denso.
  O "10.000+ CCU" do README é alegação de marketing sem metodologia.
- **Gather** (post técnico de engenheira, primária): mundo em entidades planas no Postgres,
  profundidade por coordenada Y (painter's order), metadados de catálogo compartilhados entre
  instâncias repetidas.
- **Highrise** (docs oficiais de arte): regra fixa de luz "frente/topo à esquerda" com padrões
  de sombreamento por parte do avatar — o mesmo tipo de contrato de estilo que já definimos.

## 3.1 Validação de campo (observação direta, não é fonte publicada)

Gabriel entrou no Habblet (clone não-oficial do Habbo, BR, 2009, não afiliado à Sulake —
ver §3 acima) em 2026-12-24 e observou um item "Mercedes" no catálogo: **sprite 2D**, réplica
visualmente idêntica ao carro real, incluindo detalhe de textura do banco de couro. Confirma,
por observação direta e não por fonte publicada:

- **Nenhuma contradição com a pesquisa:** o item é sprite 2D, não 3D em tempo real — consistente
  com a classificação pública do Habblet como "ambiente 2D em estilo retrô" e com o que o código
  do Habbo (qualquer geração) faz.
- **Fidelidade alta é alcançável em sprite 2D** quando a arte-fonte é detalhada — isso é a barra
  de ambição certa para a nossa forja (bake 3D→sprite): o gargalo não é a técnica de composição,
  é a qualidade do modelo/textura de origem antes do bake.
- **Risco de marca, não modelo a seguir:** uma réplica exata de um carro de marca registrada é
  uso não autorizado em um clone não-oficial — reforça, não enfraquece, a decisão já travada
  (`docs/DIRECTION.md`) de usar só design fictício. A barra de fidelidade visual pode (e deve)
  igualar isso; o conteúdo tem que ser nosso.

Prints enviados (loja "Mercedes-AMG Vanderbilt", linha "Fazenda Recanto") confirmam três padrões
de catálogo úteis de observar (estrutura, não conteúdo — ver risco de marca acima):

- **Linha de mobi com autoria creditada** ("Linha de mobis por Christian @hbtchrix") — crédito de
  artista/criador como parte da UI do catálogo.
- **Variante bespoke ≠ recolor por dye.** Os 7 itens da linha Mercedes (SLR McLaren, Maybach S600,
  ...) são **ilustrações distintas por SKU**, não a mesma malha recolorida. O motor Habbo suporta
  os dois modelos simultaneamente: itens "baratos"/sistema usam paleta (dye), itens de linha
  prestígio são sprites únicos sem dye. Vale replicar essa dualidade no nosso catálogo.
- **Catálogo organizado em linhas temáticas nomeadas** (ex.: "Fazenda Recanto", "Reino de Pedra",
  "Bar Japonês") — sidebar de linhas + grid de ícones + preview grande com carrossel de variantes
  + seletor de quantidade. Confirma de novo a estrutura set-type/furnidata já documentada em
  `docs/ASSETS.md`, agora com exemplo real de UI de loja.
- **Anti-padrão de economia observado (não replicar):** HUD do Habblet mostra saldo de
  9.000.000 de moedas — bate com relato público de ~9,9M de moeda inicial "praticamente
  impossível de gastar". É o oposto da economia de escassez/raros já travada em
  `docs/DIRECTION.md`; serve como exemplo do que evitar.

Prints adicionais (mesma sessão) revelam mais estrutura:

- **Infração de marca é nuclear, não só "borderline".** A aba "Logomarcas" vende reproduções
  literais de Nike, Louis Vuitton "Gold Edition", Apple, TikTok, Chanel, Gucci, Lacoste,
  Jordan. A aba "Times" vende emblemas reais de clubes (Corinthians, Flamengo, Barcelona).
  Qualquer uma dessas empresas pode fechar o servidor com um C&D. Reforça absolutamente
  a decisão: mesma profundidade de catálogo, **zero marcas reais**. Nossas "logomarcas" são
  de marcas fictícias do nosso universo (ver abordagem GTA em `docs/AESTHETIC.md` §8).
- **Câmbios (barras de ouro)** = segunda camada de store-of-value. O jogador compra barras
  com moedas e troca barras por outros itens. É relevante como mecânica para o nosso design
  de moeda dupla, mas sem a hiperinflação — no nosso caso, a commodity de troca seria o
  raro com ID serial, não uma barra genérica infinita.
- **Variedade temática é o engine de longo prazo.** A sidebar mostra dezenas de linhas:
  "Omertà" (máfia), "Academia do Mal", "Pães e Contos", "Luzes Neon", "Skyrim", "Valhalla",
  "Brasil" (arara azul, fauna), "Interior de Madeira", "Mochi", "Picnic Campestre" — cada
  linha é um "world-building kit" inteiro. É a variedade (não a qualidade de um item) que
  gruda. Para nós: cada linha nova de furni = feature de catálogo, não de engine.
- **Mascotes/pets são muito mais profundos** que nosso protótipo. Habblet tem cavalos,
  aranhas, coelhos (5 variantes!), crocodilos, dragões, gatos. Pets que seguem o jogador
  pela cidade são uma feature natural para fase posterior. Fauna brasileira como linha de
  lançamento: capivara, arara, mico-leão, tucano, papagaio, gato de rua (além do cachorro
  caramelo e pombo que já temos).

## 4. Lacunas que ficam em aberto (não vamos fingir que sabemos)

1. Pipeline de produção de arte original do Habbo — **desconhecido**, provavelmente pixel
   art manual 2D.
2. Arquitetura de servidor atual do Habbo, CCU real por sala/processo — **desconhecido**.
3. Formato oficial de manifesto/bundle de assets — **desconhecido** (`.nitro` é do Nitro,
   `.hab` é do `openclient`; nenhum dos dois é confirmado como formato oficial da Sulake).

## 5. Decisão que isso sustenta

Não imitamos o Habbo porque "foi assim que ele fez". Adotamos **bake 3D → sprite 2D com
dye por paleta** porque:
1. É o que o próprio runtime do Habbo (em qualquer geração) faz — sprites 2D compostos
   escalam de forma comprovada para salas lotadas em hardware fraco.
2. É um pipeline de produção real, documentado e replicável (Dead Cells).
3. Preserva o investimento já feito: o kit 3D (`prototypes/kit-*.js`) vira a **forja**
   (ferramenta de autoria), não é descartado.
4. O dye por paleta indexada (confirmado no código do Habbo) é exatamente o mecanismo das
   nossas look strings — só muda o que cada token aponta: hoje aponta pra um parâmetro de
   material 3D; na forja, aponta pra uma região de máscara no sprite assado.

Próximo passo técnico: Fase 1 — assar `makePerson` em atlas de 8 direções (ou um subconjunto
canônico, a decidir) com máscara de dye por região, e comparar lado a lado com os crops do
Habbo/Stardew.

## 6. Runtime decidido: Three.js (owner, 2026-12-24)

A questão "PixiJS vs. sprite-em-cena-3D" registrada nesta seção (ver histórico abaixo) foi
**decidida pelo dono do produto, não pela comparação técnica que esta seção tinha desenhado**:
tinycity roda em **Three.js**, sem runtime PixiJS. A comparação de dois arms (§6.2 na versão
anterior deste documento) não foi executada — a decisão veio por fora dela, e por isso
`docs/STACK.md` já não lista mais PixiJS/Babylon.js como alternativa.

Three.js é escolha **técnica de runtime**, não mudança de direção artística: proporções
miniatura de inspiração Habbo, personagens estilizados reconhecíveis, interiores compactos e
socialmente significativos, apresentação ortográfica isométrica e identidade arquitetônica/
cultural continuam a direção travada (`docs/DIRECTION.md`, `docs/AESTHETIC.md`).

### 6.1 O que existe hoje (atualizado, 2026-12-24)

- **`prototypes/city-block.html`/`city-block.js`** — primeira implementação da fundação visual:
  reaproveita o quarteirão de `one-building.js` e acrescenta um personagem de `kit-people.js`
  controlável (WASD/setas), com luz compartilhada (`kit-lighting.js`) e **oclusão correta via
  depth buffer do Three.js** (testado: personagem parcialmente atrás de uma árvore, sem nenhum
  z-sorting manual). Ver PR da implementação para screenshots.
- **`prototypes/kit-lighting.js`** (novo) — centraliza o rig de luz que antes só existia
  duplicado em `one-building.js` e `forge-person.js`; `STYLE.light` em `asset-spec.js` agora
  guarda cor/intensidade/tonemapping como dado real, não prosa (lacuna identificada na auditoria
  anterior, agora corrigida).
- **`forge-person.html`/`forge-person.js`** continuam existindo e assando atlas 2D — não foram
  descartados pela decisão Three.js. O city-block usa a geometria 3D viva de `makePerson`
  diretamente (não um atlas assado) porque já compartilhava o rig de luz corretamente sem
  código de composição novo — escolha pragmática para esta milestone, não veredito definitivo
  sobre representação de personagem (ver §6.2).

### 6.2 Representação de personagem — ainda em aberto (dentro do Three.js)

A escolha de runtime não decide isto: Three.js aceita tanto geometria 3D viva quanto sprite
assado como billboard. O que a implementação atual (`city-block.js`) usa e o que seria a
alternativa:

| Critério | 3D vivo (`makePerson`, usado hoje) | Sprite assado como billboard (não testado) |
|---|---|---|
| Luz/sombra | Automática — é geometria real na cena, recebe luz/sombra do motor sem trabalho extra | Precisa do mesmo cuidado do bake: assado com o rig de `kit-lighting.js`, reage bem a luz estática, não a luzes dinâmicas sem rebake |
| Profundidade/oclusão | Correta de graça (depth buffer) — confirmado nesta sessão com a árvore | Também correta de graça se for `THREE.Sprite`/plano no mesmo depth buffer — não testado ainda, mas tecnicamente deveria funcionar igual |
| Camadas (roupa/acessório) | Natural — materiais/meshes separados por região, já é como `makePerson` funciona | Exige cuidado: camadas 2D coplanares podem sofrer z-fighting, pede offset de profundidade por camada |
| Produção de asset | Zero bake — usa a geometria paramétrica direto; qualquer mudança de look é instantânea | Precisa rebakar o atlas a cada mudança de look/paleta/pose; mais passos de pipeline |
| Performance com muitas instâncias | **Não medido.** Geometria completa por avatar (ossos, materiais, draw calls) tende a custar mais por instância que um sprite; sem teste de carga nesta sessão | Sprite billboard é mais barato por instância (uma textura, um quad) — é a premissa original do pipeline Habbo/Dead Cells, mas não comparado lado a lado com 3D vivo neste repositório |
| Esforço de implementação até agora | Baixo — zero código de composição novo, só reaproveitar `makePerson` | Ainda não escrito — precisaria de `THREE.Sprite` ou plano com shader de billboard |

**Decisão prática para esta milestone:** seguir com 3D vivo (já funciona, já está no repo).
**Em aberto de verdade:** se/quando o número de avatares simultâneos numa sala virar
preocupação de performance, testar sprite billboard lado a lado com números reais de FPS —
não antes disso, pra não otimizar prematuramente algo que pode nunca ser gargalo.

### 6.3 Histórico (preservado por evidência, não mais o plano ativo)

A auditoria de documentação anterior (ver commits do PR de docs, 2026-12-24) investigou e
comparou PixiJS vs. sprite-em-cena-3D em detalhe — nenhum código PixiJS existia no repositório,
nenhum atlas assado tinha sido recolocado numa cena iluminada, e um experimento de dois braços
foi desenhado mas não executado. Essa comparação ficou **substituída** pela decisão direta do
dono do produto (§6 acima), não invalidada por evidência — registrar aqui só para quem perguntar
"por que Three.js e não PixiJS" encontre o raciocínio, não porque a decisão ainda esteja em
aberto.
