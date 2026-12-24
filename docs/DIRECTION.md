# Direção de design

## O jogo em uma frase
Um mundo social multiplayer **18+** onde **status é o motor** — economia, propriedade,
carreira (inclusive crime) e raros alimentam um sistema de status **visível**, performado
em espaços sociais compartilhados. Estética "tiny-realista" de cidade costeira inspirada no Rio.

## A fun (o que foi aprendido por tentativa e erro)
A diversão **NÃO** é drama / decisão climática / confronto de status. É um **estado contínuo**,
estilo Habbo/Bloxburg/Brookhaven:
1. **Presença** — estar num lugar bonito com outras pessoas reais.
2. **Criação** — ter um espaço seu (casa, negócio, visual) pra construir e caprichar.
3. **Ser visto** — os outros passam, veem o que você fez, e isso te dá lugar na comunidade.

Economia, carreira, crime e a escada de status são **profundidade de longo prazo** (o motivo de
voltar amanhã), **não** o que acontece no minuto a minuto.

## Core loop (três escalas)
- **60s:** fazer algo que progride/ganha (trabalho, ação social, mexer no seu espaço).
- **1 sessão:** converter ganho em **status visível** (comprar um raro, melhorar o espaço, mostrar).
- **1 semana:** marco de status público (raro sazonal, evento/competição onde status é exibido).

## Decisões travadas
- **Multiplayer** — não é preferência, é requisito: status sem plateia não existe.
- **18+** — certo. Mas 18+ NÃO elimina moderação; denúncia + moderação de sala desde o dia 1
  (lição do Habblet).
- **Espaços 3D instanciados** (mecânica do Habbo: você entra numa rua/casa/bar, cada um é uma sala
  servida) — NÃO mundo aberto contínuo. Barato, provado, escala.
- **Estética "tiny-realista"** render 3D, cliente web-nativo (zero-fricção "abre o link e tá dentro").
- **Status visível, nunca por confronto.** Expresso pelo espaço/raros/fit, notado no convívio.
- **Crime/carreira/empresa** = camadas opcionais de profundidade, não o core do minuto a minuto.
- **Moeda dupla** (grátis ganha jogando + premium) pra manter não-pagante dentro da economia de status.

## Cortado do v1 (não sustenta o loop de status; são os 2 problemas mais difíceis de MP)
- **Evolução de zona / desenvolvimento de bairro** → fase 2/3.
- **Sucessão / geração** → fase 2/3 (e, se voltar, SEMPRE opcional, nunca forçada; sem morte permanente obrigatória).

## Monetização
- Freemium com anúncio no tier grátis (padrão Matchday27: nunca disfarçado de botão do jogo,
  sempre com opção paga barata de remover, nunca pedir pra instalar software de terceiro).
- Cosmético/decoração como venda principal (dado do Brookhaven: customização é o gasto nº 1).
- Raros com **ID único numerado** (modelo LTD do Habbo) + raros de evento que dinheiro não compra.
- Objetivo: reinvestir no projeto / custear desenvolvimento, não "ficar rico".

## Em aberto (decidir)
- **Rio-específico vs. costeiro-genérico** — a estética (Habbo open-world + cidade/praia/natureza)
  está travada; a "brasilidade explícita" é adiável (pode testar a estética sem decidir isso).
- **Nome da cidade/jogo** e identidade de marca (monumento "O Elo", gentílico, moeda).
- **Representação de favela** — manter a textura real (desigualdade, comunidade de encosta) com
  cuidado de design; referência: Maloca Games/CUFA (favela como lugar que você constrói, não cenário de tiro).

## Risco a derrubar antes de construir pesado (dois, independentes)
- **Risco A (técnico/arte):** "tiny-realista" é alcançável a custo baixo? → teste: uma quadra costeira
  bonita reaproveitando CC0 + estilização, sem modelar à mão. (Não exige decidir sobre o Rio.)
- **Risco B (design/retenção):** o loop presença+criação+ser-visto gruda? → teste com protótipo feio
  (a estética não importa aqui), só o loop social.

## Frameworks de referência
MDA (Hunicke/LeBlanc/Zubek), Elemental Tetrad (Schell), Self-Determination Theory /
"Glued to Games" (Rigby & Ryan — competência/autonomia/relatedness), Machinations (economia),
Lean Startup / Riskiest Assumption Test, benchmarks de retenção/monetização (D1/D7/D30, DAU/MAU, ARPDAU).
