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

### Economia a serviço da vida social, não o contrário

A relação entre economia e presença social é direcional: dinheiro, propriedade e carreira
existem para **alimentar status visível e criação** (os dois primeiros pilares), não para virar
um minijogo paralelo que compete pela atenção do jogador com o convívio. Na leitura MDA
(Hunicke/LeBlanc/Zubek): a **mecânica** é trabalho/produção/troca; a **dinâmica** resultante é
acumulação visível e escassez negociada; a **estética** (a experiência que isso deve produzir)
é *expression* e *fellowship* — show e pertencimento — nunca *challenge* por si (grind) nem
*submission* (abandonar o controle pra um sistema externo, como planilha). Se uma feature
econômica não converte em identidade visível ou em motivo de convívio, ela está servindo a
dinâmica errada, mesmo que tecnicamente funcione.

Em termos de PENS (Rigby & Ryan — competência/autonomia/relatedness): presença mapeia pra
*relatedness*, criação mapeia pra *autonomia* + *competência*, ser visto fecha o ciclo de volta
em *relatedness*. Carreira/crime são jogáveis como fonte adicional de *competência*, mas só
valem a pena na medida em que alimentam os outros dois — não têm estética própria independente.

## Pilares de design

Toda funcionalidade deve servir pelo menos um destes pilares. Se não serve nenhum, não entra.

- **Presença** — estar no mundo deve ser agradável mesmo sem executar tarefas.
- **Identidade visível** — a identidade do jogador é reconhecível por aparência, propriedade e criação.
- **Interdependência social** — jogadores têm motivos naturais para interagir e depender uns dos outros.
- **Propriedade significativa** — propriedades e objetos possuem história, utilidade e significado.
- **Progressão acessível** — um jogador novo ou não pagante consegue participar da sociedade.
- **Autenticidade costeira** — a cidade tem identidade própria, coerência cultural e espacial.

## Anti-goals

Não é um simulador de planilhas com cidade decorativa, GTA multiplayer centrado em violência,
idle game disfarçado de mundo social, jogo que depende de obrigações diárias, plataforma de
especulação financeira, metaverso genérico sem identidade cultural, nem reprodução de Habbo,
Sims ou Brookhaven. Pagar nunca deve ser a única maneira de obter reconhecimento.

## Core loop (três escalas)
- **60s:** fazer algo que progride/ganha (trabalho, ação social, mexer no seu espaço).
- **1 sessão:** converter ganho em **status visível** (comprar um raro, melhorar o espaço, mostrar).
- **1 semana:** marco de status público (raro sazonal, evento/competição onde status é exibido).

## Status das decisões: travado ≠ validado

"Travado" abaixo significa **decisão de design aprovada para orientar prototipagem**, não
mecânica confirmada por jogador real. Nenhuma das mecânicas desta seção (moeda dupla, academia
muda o corpo, negócio com bot, tiers de rosto) tem evidência de playtest — são hipóteses de
design coerentes entre si, a validar quando houver protótipo jogável (ver "Risco B" mais abaixo).
Travar a decisão evita retrabalho e indecisão; não é alegação de que o loop vai grudar.

## Decisões travadas
- **Multiplayer** — não é preferência, é requisito: status sem plateia não existe.
- **18+** — certo. Mas 18+ NÃO elimina moderação; denúncia + moderação de sala desde o dia 1
  (lição do Habblet).
- **Espaços 3D instanciados** (mecânica do Habbo: você entra numa rua/casa/bar, cada um é uma sala
  servida) — NÃO mundo aberto contínuo. Barato, provado, escala.
- **Estética "tiny-realista"** render 3D, cliente web-nativo (zero-fricção "abre o link e tá dentro").
- **Status visível, nunca por confronto.** Expresso pelo espaço/raros/fit, notado no convívio.
- **Crime/carreira/empresa** = camadas opcionais de profundidade, não o core do minuto a minuto.
  Referências: Sims (profissão com progressão e identidade), SimCompanies (cadeia produtiva
  entre jogadores), BitLife (escolhas com consequência de longo prazo), GTA (crime como caminho
  alternativo de status). **Risco a resolver antes de implementar:** se crime for mais lucrativo
  ou mais divertido que as alternativas legais, todo mundo vira criminoso e a economia legítima
  colapsa. Antes de prototipar, estudar como esses jogos equilibram risco/recompensa entre
  caminhos legais e ilegais, e como a interdependência social pode criar pressão natural contra
  o desequilíbrio. Documentar a análise antes de implementar — não está feito ainda.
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

## Customização de personagem (travado)

### Body types (6, discretos)

| Tipo | Visual | Como se obtém |
|---|---|---|
| Magro | Ombros estreitos, membros finos | Criação de personagem (grátis) |
| Padrão | Proporção média | Criação de personagem (grátis) |
| Forte | Ombros largos, braços definidos | Academia (tempo + $$$ in-game) |
| Gordo | Barriga, rosto redondo | Consequência de hábitos in-game |
| Musculoso | V-shape, definição | Academia intensiva (mais tempo + $$$) |
| Fisiculturista | Hipertrofia extrema, veias, volume | Academia + dieta + dedicação longa |

Body type não é cosmético instantâneo — é **progressão real**. Frequentar academia
(negócio de outro jogador!) muda o corpo ao longo de semanas. Hábitos alimentares
in-game afetam. É mecânica de Sims com consequência social de GTA.

### Rosto (tiers por $$$ in-game, não dinheiro real)

**Grátis (estilo FIFA "quick match"):**
- 8-12 presets de rosto (já reconhecíveis e bonitos)
- Cor de pele (paleta completa — NUNCA cobrar por representação)
- Cor e estilo de cabelo (10-15 estilos base)
- Cor dos olhos
- Barba (3-4 estilos)

**Pago ($$$ in-game):**
- Ajuste facial fino (nariz, queixo, maçã do rosto)
- Mais cabelos (20-30 extras)
- Cicatrizes, sardas, pintas, maquiagem
- Tatuagens

**Prestige (muito $$$ ou conquista):**
- Rosto totalmente custom (slider fino)
- Tatuagens exclusivas
- Cortes de salão (negócio de outro jogador!)

**Filosofia:** identidade começa pela roupa (como Habbo — todo mundo reconhecível
pelo outfit), evolui pro rosto (como GTA — identidade pessoal forte) conforme o
jogador investe tempo e dinheiro in-game. Ninguém se sente excluído no tier grátis.

### Mesh pipeline (implicação técnica)

Base travada: **Blender Studio CC0 Human Base Meshes** (`GEO-body_male_stylized`) + cel-shader
de 8 tons, assado em sprite — identidade visual do personagem em
[`docs/AESTHETIC.md`](AESTHETIC.md) §0, pipeline de referência em
[`prototypes/forge-character-v9.py`](../prototypes/forge-character-v9.py).

Cada body type = mesh base separado (ou morph targets no mesmo GLB) sobre essa base.
Cada face preset = mesh de rosto separado (snap no bone da cabeça).
Features pagas = peças modulares (nariz, queixo, olhos); roupa/acessório = camadas PNG
independentes (dress-up doll).
A forja bake resolve o custo: renderiza uma vez, serve pra sempre — 6 body types ×
12 faces × N roupas é custo de bake time, não runtime. O sprite assado entra no mundo 3D
como billboard (modelo HD-2D).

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

## Frameworks de referência (aplicados, não citação de parede)

MDA e PENS já estão aplicados acima (economia a serviço da vida social). Dois pontos adicionais
de GameFlow (Sweetser & Wyeth) relevantes para o Risco B (loop social gruda?):

- **"Clear goals"** — o loop de 3 escalas (60s/sessão/semana) só funciona se o jogador souber a
  qualquer momento o que fazer a seguir; isso é testável no protótipo feio do Risco B sem
  precisar da estética pronta.
- **"Feedback"** — status visível exige que a mudança de patrimônio/espaço seja **perceptível
  no mundo compartilhado em tempo real** (alguém te vê com o item novo), não só numa tela de
  perfil; isso é um requisito de arquitetura (sincronização de sala), não só de arte.

Outras referências usadas pontualmente: Elemental Tetrad (Schell) para separar
mecânica/narrativa/estética/tecnologia nas seções de customização; Machinations para desenhar
a economia (quando ela for modelada, ver `docs/BUSINESSES.md` §6 em aberto); Lean Startup /
Riskiest Assumption Test para os dois riscos abaixo; benchmarks D1/D7/D30 e ARPDAU só quando
houver dado real de playtest — não há nenhum ainda, não inventar número.
