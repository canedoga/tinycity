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

## 6. Questão em aberto (não resolvida silenciosamente)

Este documento e `docs/STACK.md` travam **PixiJS** como compositor runtime (sprites 2D puros,
ordenação por profundidade, sem geometria 3D por frame) — é também o que a issue do Plane
"PixiJS compositor — sprites em cena 2D isométrica" assume como plano.

Experimentos mais recentes (fora deste repositório, em `docs/AESTHETIC.md` §8.1 "HD-2D") foram
na direção oposta: **sprite 2D posicionado dentro de uma cena 3D real** (Three.js), recebendo
luz e sombra da cena como um objeto físico — o modelo Octopath Traveler/HD-2D, não o modelo
Habbo/PixiJS puro. As duas arquiteturas têm implicações técnicas diferentes (compositor 2D vs.
motor 3D com sprites como billboards) e não foram reconciliadas.

**Isto é uma decisão em aberto, não uma correção silenciosa do que está travado.** Antes da
Fase 1 do compositor (PixiJS ou Three.js+billboard), validar as duas abordagens lado a lado
contra o mesmo atlas de sprite e decidir com evidência visual — não por preferência a priori.

### 6.1 O que existe hoje (investigação, 2026-12-24)

Nenhuma das duas arquiteturas abaixo foi de fato prototipada ponta a ponta. O que existe:

- **Nenhum código PixiJS no repositório.** Zero import, zero dependência. A decisão "PixiJS"
  em `docs/STACK.md`/`RENDERING.md` e na issue do Plane é só documental.
- **`forge-person.html`/`forge-person.js`** renderizam `makePerson` (geometria 3D completa,
  Three.js) ao vivo num canvas isolado e exportam um atlas 2D assado — mas o atlas resultante
  nunca foi recolocado numa cena 3D com luz/sombra do ambiente, nem composto num runtime 2D tipo
  PixiJS. É o forno, não o prato servido.
- **`one-building.js`** é o ambiente 3D (iluminação, câmera, prédios) sem nenhum avatar/sprite
  dentro ainda.
- Nenhum atlas assado está commitado no repo (`git ls-files` confirma: só screenshots em
  `docs/img/`, nenhum atlas de sprite em `prototypes/`).

Ou seja: a pergunta "PixiJS ou sprite-em-cena-3D" ainda não tem **nenhum** dos dois lados testado
de verdade — é escolha entre duas hipóteses igualmente não validadas, não entre uma implementada
e uma experimental.

### 6.2 Comparação (análise, não veredito)

| Critério | Sprite 2D + PixiJS (modelo Habbo) | Sprite assado dentro de cena 3D (modelo HD-2D/Octopath) |
|---|---|---|
| Luz/sombra no personagem | Assada no bake; não reage a luzes dinâmicas da cena (vela, farol de carro) sem rebakar ou truque de LUT em runtime | Luz real da cena 3D ilumina o sprite como um cartão físico — fontes dinâmicas funcionam de graça (confirmado por fonte técnica, `docs/AESTHETIC.md` §8.1) |
| Profundidade/oclusão | Ordenação manual por `z = f(x,y)` (fórmula do próprio Habbo, §1 acima) — robusta, mas 2D puro: objeto 3D real (carro, prédio) não oclui parcialmente o sprite com profundidade de verdade | Depth buffer do motor 3D resolve oclusão parcial automaticamente (sprite atrás de um poste, por trás de metade de um carro) sem lógica extra |
| Camadas de personagem (roupa/acessório) | Natural — é o próprio motivo do pipeline de layers (Habbo figure parts) | Precisa de cuidado extra: várias camadas 2D sobrepostas como planos 3D coplanares sofrem z-fighting; exige offset de profundidade por camada |
| Produção de asset | Um atlas 2D plano por direção/pose — leve pra gerar e versionar | Mesmo atlas, mas precisa também definir como o "cartão" se orienta em relação à câmera (billboard travado vs. plano fixo); mais uma decisão de pipeline |
| Performance/memória no browser | PixiJS: benchmark Bunnymark 100 mil sprites ~15ms CPU (fonte: blog oficial PixiJS v8, citado em `RENDERING.md` §3) — barato, provado pra volume alto | Three.js com sprites billboard + ambiente 3D completo: sem benchmark próprio feito; custo adicional é o ambiente 3D (geometria/luz/sombra) que já pagamos de qualquer forma pros prédios — o delta real é só o billboard, não medido |
| Complexidade de implementação | Runtime 2D separado do ambiente 3D = dois motores de render coexistindo na mesma página (Three.js pro mundo, PixiJS pros avatares) ou compositação em camadas DOM/canvas | Um motor só (Three.js) — menos integração, mas exige dominar billboard/sprite-in-3D do Three (`THREE.Sprite` ou plano com shader custom) |
| Extensibilidade futura | Catálogo de roupas/dye por paleta é o caso de uso nativo do Habbo — mapeia direto | HD-2D é usado em jogos com câmera fixa; se um dia quisermos rotação de câmera livre, sprite billboard tem limite de ângulos assados (8 direções != câmera livre) — mesmo limite existe no PixiJS, não é diferencial |
| Híbrido (avaliado, não descartado) | — | **Tecnicamente viável:** ambiente 3D real (como já temos) + avatares/veículos como sprite billboard dentro dele, sem runtime PixiJS separado. Resolveria luz/oclusão automaticamente mantendo um motor só. Evita o "dois motores coexistindo" do PixiJS puro. É a opção que os experimentos recentes (fora deste repo) começaram a testar informalmente, mas sem comparação controlada. |

### 6.3 Experimento pequeno e comparável (definição, não implementação)

Reaproveitando o que já existe, sem escrever runtime novo nesta tarefa:

1. Assar **um** atlas de 8 direções com `forge-person.js` (já faz isso) e commitar como fixture
   de teste (`data/fixtures/` ou similar), pra não depender de bake ao vivo na comparação.
2. **Braço A (PixiJS):** página mínima com PixiJS carregando esse atlas, 1 sprite parado +
   1 "prédio" placeholder (retângulo) atrás, luz simulada só por sprite pré-tingido (sem luz
   dinâmica) — mede o caso de uso real do Habbo.
3. **Braço B (sprite-em-3D):** página mínima reaproveitando o rig de luz já existente de
   `one-building.js`/`forge-person.js` (mesmas constantes, ver `docs/ASSETS.md` §3), com o
   mesmo atlas aplicado a um `THREE.Sprite` (ou plano com billboard) dentro da cena, ao lado de
   um volume 3D simples (caixa) no lugar do prédio.
4. Comparar visualmente (contact sheet lado a lado) e medir: FPS com 50/200 instâncias, uso de
   memória, e se a oclusão parcial sprite-atrás-de-caixa funciona sem código extra no braço B.
5. Decisão com evidência visual + números, não preferência a priori — registrar o resultado
   neste documento substituindo esta seção.

Este experimento não foi executado nesta revisão (é código, não documentação) — fica registrado
como a forma concreta de resolver a pendência da §6.
