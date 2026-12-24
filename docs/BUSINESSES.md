# Negócios jogáveis: qualquer quarto pode virar um negócio

> Ideia central (conversa 2026-12-24): o Habbo já tinha a peça que faltava pra isso virar
> mecânica — **móveis específicos por tipo de negócio** (uma linha inteira de "Bar Japonês",
> por exemplo) e **bots** (NPCs contratáveis dentro do quarto). A combinação das duas
> coisas é o que permite abrir qualquer tipo de negócio sem o dono ter que estar logado
> trabalhando o tempo todo.

## 1. A peça que já existe: furnidata por "linha" de negócio

`docs/ASSETS.md` já documenta que o furnidata do Habbo é organizado em **set types** (conjuntos
temáticos nomeados), e os prints do Habblet (`docs/RENDERING.md` §3.1) confirmam isso com
exemplos reais: "Bar Japonês", "Fazenda Recanto", "Reino de Pedra" são catálogos inteiros,
não itens soltos.

Isso significa que **o catálogo em si já é o que viabiliza qualquer vertical de negócio**: não
precisamos de um sistema novo, precisamos de **linhas de itens suficientes por vertical**.
Cada linha vem com os móveis que fazem aquele negócio ser reconhecível e funcional:

| Vertical | Itens de linha (exemplos) | Já modelado no protótipo |
|---|---|---|
| Mercado/mercearia | geladeira expositora, caixa registradora, prateleira, cesta, balança, placa de preço | **Mercado Ondina** (`kit-hero-3d.js`) |
| Padaria | balcão de vitrine, forno, expositor de pão/bolo, toldo listrado | **Padaria Estrela** (`kit-neighbors.js`) |
| Bar/boteco | chopeira, prateleira de garrafas, balcão, banquinho, porta de enrolar | **Boteco Coral** (`kit-neighbors.js`) |
| Bar japonês | balcão de sushi, lanterna, cortina noren, cadeira baixa | a construir |
| Farmácia | balcão com vitrine de remédio, geladeira de produto, placa de cruz verde | a construir |
| Conveniência de posto | bomba de combustível, geladeira de bebida, prateleira de snack, caixa | a construir |
| Restaurante | mesa posta, cardápio, cozinha aberta/balcão, garçom | a construir |

A lição prática: **cada negócio novo = uma linha de furni nova**, não uma feature de engine
nova. O custo de adicionar uma vertical é produção de arte (via forja, Fase 1+), não
programação de sistema.

## 2. O peso de operar: por que bots resolvem o problema real

Problema identificado: se todo negócio exige o dono logado e "trabalhando" o tempo todo pra
funcionar, isso não escala — a maioria dos jogadores não quer um segundo emprego dentro do
jogo. O Habbo já resolveu isso com **bots**: NPCs que o dono posiciona no quarto, com falas e
comportamento configuráveis, que ficam lá mesmo com o dono offline.

Para nós, isso vira a peça central do sistema de negócio:

- **Dono ausente, negócio funciona:** um bot atrás do balcão "atende" quem entra (anima,
  responde com falas pré-definidas, opcionalmente processa a venda/transação automaticamente).
  O dono ganha renda passiva proporcional à linha do negócio e ao tráfego do quarto.
- **Dono presente, negócio rende mais:** jogar no próprio balcão (em vez de usar o bot) dá bônus
  — isso recompensa quem quer "trabalhar de verdade" como jogo ativo, sem obrigar quem só quer
  construir e deixar rodando.
- **Contratar bot ≠ contratar amigo:** o jogador pode preencher a vaga com um **bot** (sempre
  disponível, previsível, sem custo social) ou convidar um **amigo real** pra trabalhar lá
  (menos confiável, mas gera o loop social que realmente queremos).

## 3. O loop social que isso destrava

Esse é o ponto mais importante: bots tiram a obrigação, mas a opção de usar **gente de verdade**
no lugar do bot é o que gera o resto do loop:

1. Dono abre o bar, bota um amigo pra "trabalhar" (ou um bot, se preferir).
2. Amigos do amigo entram pra visitar/beber/socializar — e o dono do quarto ganha visibilidade.
3. O quarto vira um **third place** reconhecido (pilar já travado em `docs/DIRECTION.md`):
   tem identidade, tem "regulares", vira ponto de encontro.
4. Convites em cascata (amigo convida amigo) são orgânicos — ninguém precisa "promover", o
   negócio já é o motivo social de estar ali.

Isso encaixa diretamente no pilar de design já travado (presença + criação + ser visto) e dá
uma razão concreta para a carreira/trabalho (hoje descrita em `DIRECTION.md` como "profundidade
de longo prazo") virar also um motivo de visita social, não só uma fonte de moeda solo.

## 4. "Supermarket Simulator" como chassi, não como limite

A pergunta de design que isso resolve: **que tipos de negócio o jogador pode abrir?**
Resposta proposta: **qualquer um, desde que exista uma linha de furni pra ele e que ele tenha
sentido dentro do jogo** — não é uma lista fechada de 3 tipos de quarto, é um catálogo que
cresce. O risco a controlar é justamente o oposto do problema do Habblet (catálogo gigante sem
curadoria): cada vertical nova precisa:

- Ter **demanda social real** (é um lugar que dá vontade de visitar, não só decorar sozinho).
- Ter **custo de produção justificável** (a forja de sprites barateia isso, mas item bespoke
  ainda tem custo de artista).
- Não **inflar a economia sem controle** (receita passiva de bot precisa ter teto/custo de
  manutenção, senão vira o mesmo problema de moeda infinita já identificado no Habblet).

## 5. v1 proposto

Como já temos três negócios modelados no prédio-estudo (Mercado Ondina, Padaria Estrela, Boteco
Coral), o v1 natural é: **esses três tipos primeiro**, com bot simples (anima + fala, sem
economia real ainda) — validar o loop social de visita antes de construir a camada econômica
completa (renda passiva, contratação, balanceamento). Novas verticais (bar japonês, farmácia,
conveniência) entram depois que o loop já estiver provado com os três primeiros.

## 6. Em aberto

- **Economia do bot:** custo de manutenção, limite de bots por conta, se bot "aprende"/melhora
  com uso, ou é estático.
- **Balanceamento dono-ativo vs. bot:** quanto o bônus de jogar ativamente deve valer sem
  tornar o modo passivo inútil (ou vice-versa, sem tornar o modo ativo obrigatório).
- **Limite de negócios por jogador** — evitar que um jogador acumule dezenas de "lojas-bot"
  como fazenda de renda passiva sem presença social real (contradiria o pilar de design).
- **Itens sensíveis em jogo 18+** (bar/álcool) — já coberto pelo gate de idade geral do jogo;
  não deve exigir regra adicional além da já travada em `DIRECTION.md`.
- **Fontes e sumidouros de moeda, economia-wide (não só bot):** nenhum documento modela a
  economia completa ainda — `DIRECTION.md` trava "moeda dupla" e "raros com ID serial" como
  conceito, mas não lista de onde o dinheiro grátis entra (trabalho? ação social? login diário?)
  nem onde ele é destruído (manutenção? impostos? depreciação de item?). Sem sumidouro, toda
  economia com fonte infinita vira o anti-padrão já observado no Habblet (`RENDERING.md` §3.1,
  saldo de 9M de moeda "impossível de gastar"). **Não modelar isso agora** — registrar como
  pré-requisito antes de qualquer sistema de moeda entrar em código, com Machinations como
  ferramenta de diagrama quando chegar a hora (ver `DIRECTION.md` "Frameworks de referência").
- **Mobilidade econômica:** o pilar "progressão acessível" (`DIRECTION.md`) diz que um jogador
  não-pagante consegue participar da sociedade, mas não define se ele consegue **subir** de
  classe econômica só jogando (sem gastar dinheiro real) em prazo razoável, ou se status alto
  fica estruturalmente atrelado a tempo de conta/gasto. Em aberto; decidir antes de precificar
  qualquer raro ou negócio de alto escalão.
