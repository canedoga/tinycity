# agents.md — tinycity

**Repo:** `canedoga/tinycity` (branch `main`)
**Plane:** `TINYCITY` project at `plane.gabrielcanedo.com/tinycity/`
**CI:** GitHub Actions (`.github/workflows/ci.yml` + `pages.yml`)
**Preview:** GitHub Pages (`canedoga.github.io/tinycity/`)

## Produto

O nome de trabalho é `tinycity`. Preserve-o até que o nome definitivo seja aprovado.

Jogo social multiplayer 18+, browser-first, numa cidade costeira fictícia inspirada no Rio de Janeiro. Estética "tiny-realista" (maquete densa, câmera oblíqua, luz quente, sem contorno cartoon). Fase atual: exploração e protótipo de estética e pipeline de assets. Nada de produção ainda.

A diversão é um estado contínuo — presença, criação e ser visto — e não drama, confronto ou decisão climática. Economia, carreira e status são profundidade de longo prazo, não o minuto a minuto.

### Pilares de design

Toda funcionalidade deve servir pelo menos um destes pilares. Se não serve nenhum, não entra.

- **Presença** — estar no mundo deve ser agradável mesmo sem executar tarefas.
- **Identidade visível** — a identidade do jogador é reconhecível por aparência, propriedade e criação.
- **Interdependência social** — jogadores têm motivos naturais para interagir e depender uns dos outros.
- **Propriedade significativa** — propriedades e objetos possuem história, utilidade e significado.
- **Progressão acessível** — um jogador novo ou não pagante consegue participar da sociedade.
- **Autenticidade costeira** — a cidade tem identidade própria, coerência cultural e espacial.

### Carreiras, profissões e crime

Referências: Sims (profissões com progressão e identidade), SimCompanies (cadeia produtiva entre jogadores), BitLife (escolhas com consequências de longo prazo), GTA (crime como caminho alternativo de status). O sistema de carreiras é direção futura — não implementar agora.

O risco principal é equilíbrio: se crime for mais lucrativo ou mais divertido que as alternativas legais, todos vão querer ser criminosos e a economia legítima colapsa. Antes de implementar, é necessário estudar como esses jogos equilibram risco/recompensa entre caminhos legais e ilegais, e como a interdependência social pode criar pressão natural contra o desequilíbrio. Documentar a análise antes de prototipar.

### Anti-goals

Não é um simulador de planilhas com cidade decorativa, GTA multiplayer centrado em violência, idle game disfarçado de mundo social, jogo que depende de obrigações diárias, plataforma de especulação financeira, metaverso genérico sem identidade cultural, nem reprodução de Habbo, Sims ou Brookhaven. Pagar nunca deve ser a única maneira de obter reconhecimento.

## Estética e assets

O contrato visual é o `prototypes/asset-spec.js` (`STYLE` e `PALETTES`). Mudanças semânticas pedem bump de versão.

- Câmera canônica: ortográfica, 30° elevação, 45° azimute. Assets devem ler bem neste ângulo.
- Escala métrica: 1 unidade = 1 metro. Pessoa ≈ 1,68 m. Compressão vertical de prédios é decisão futura.
- Paleta indexada e fechada. Só acrescente índices no fim; nunca altere existentes.
- Dois trilhos de arte: **sistema/reproduzível** (look strings determinísticas) e **autoral/peça única** (prédios um a um). Ambos respeitam a mesma câmera, luz, escala e paleta.
- Look string é a identidade de aparência no banco. Mesma seed + mesma versão = mesmo asset. `data/asset_manifest.json` é o manifesto congelado; `npm run validate` falha se divergir.
- Commits de arte incluem: diff do gerador/paletas, manifesto atualizado, contact sheet e validação verde.

### Clean room

Referências de Habbo e outros jogos servem para extrair mecânica e arquitetura de dados, nunca arte, sprites, código, paletas hex, nomes, ícones, fontes, sons ou logos. Ler → escrever a regra em prosa própria → implementar do zero.

## Arquitetura

- TypeScript em tudo. Three.js (cliente 3D), React (UI), Colyseus (multiplayer), PostgreSQL (persistência).
- Browser-first, zero-fricção. Mobile via PWA/Capacitor sobre o mesmo cliente web.
- Espaços instanciados (modelo Habbo: cada rua/casa/bar é uma sala servida), não mundo aberto contínuo.
- O protótipo atual é JS puro sem dependências e sem bundler. Quando entrar Vite+TS, entra `tsc --noEmit` + ESLint + Vitest.
- Assets de terceiros: somente CC0 ou equivalente. IA generativa 3D (Meshy/Rodin) somente para peças-herói pontuais, nunca como fábrica de cidade.

## Multiplayer e economia

O servidor é autoritativo. Essas invariantes valem desde o primeiro sistema econômico:

- Cliente solicita ações; servidor determina resultados. Mensagens do cliente são entrada não confiável.
- Mutações econômicas (compra, transferência, pagamento) são atômicas e idempotentes.
- Raros com ID único numerado: um raro nunca pertence a dois jogadores simultaneamente.
- Transações relevantes têm histórico verificável.
- Desconexão não duplica, perde ou corrompe patrimônio.
- Estado persistente não depende exclusivamente da memória de uma sala Colyseus.
- Mensagens e operações têm limites contra abuso.

Decisões de economia (inflação, escassez, monetização, moeda premium, mercado) devem ser documentadas antes de implementadas. Agentes não tomam decisões econômicas implicitamente.

## Engenharia

- O VPS é a estação de desenvolvimento. Repositório, protótipos, builds e sessões ficam lá.
- GitHub como remoto e CI. GitHub Pages para o site de protótipos. Cloudflare Pages ou Vercel quando houver servidor.
- Sem dependências Node no protótipo (Three.js via importmap CDN). Sem gastos adicionais.
- Segredos em variáveis de ambiente no VPS ou nos serviços de deploy. Nunca em commits.
- Prefira código claro a abstrações prematuras. Documente invariantes e decisões não óbvias.
- Trate falhas em fronteiras de confiança, persistência e operações distribuídas.

## Entrega

- Utilize o Plane como fila simplificada de trabalho. Antes de implementar, consulte a issue atribuída, seu estado, escopo, critérios de aceite e dependências; atualize o estado conforme o progresso real. Evite planos, tarefas, relatórios e documentação redundantes.
- Trabalhe de forma autônoma e contínua em direção ao objetivo do produto. Identifique, priorize e mantenha no Plane as tarefas necessárias com base neste documento e no estado atual do projeto.
- Prossiga de uma tarefa para a seguinte sem aguardar novas instruções, desde que o trabalho esteja dentro do escopo e da autoridade estabelecidos.
- Trabalhe em branch isolada. No PR, vincule a issue e registre as mudanças, o SHA verificado e as evidências.
- `npm run ci` (validate + check + build) antes de submeter.
- Para mudanças visuais, inclua contact sheet renderizada na câmera canônica.
- Inspecione implementações existentes antes de criar sistemas, geradores ou componentes novos.
- Preserve decisões aprovadas. Proponha mudanças com evidência e trade-offs; não as substitua silenciosamente.
- Registre limitações, questões não resolvidas e premissas não verificadas.
- Uma funcionalidade está concluída quando o CI passa, a contact sheet demonstra coerência visual e o comportamento esperado funciona no navegador. Marque a issue como Done somente após comprovar os critérios de aceite.

## Autoridade

Implementação rotineira, commits em branches de funcionalidade e protótipos exploratórios são permitidos. Exigem aprovação: mudanças no contrato visual (`STYLE`/`PALETTES`), novas dependências pagas, decisões econômicas estruturais, alterações de infraestrutura, e mudanças neste arquivo.

Investigue antes de perguntar. Tome decisões rotineiras de implementação com autonomia. Interrompa quando uma decisão exigir aprovação humana ou uma ambiguidade relevante afetar o produto.

## Docs map

| Doc | Purpose |
|---|---|
| `docs/DIRECTION.md` | Locked game design: core loop, scope, risks, what's in/out |
| `docs/RENDERING.md` | Rendering pipeline decision with sourced research |
| `docs/AESTHETIC.md` | Visual target, HD-2D references, proportion rules |
| `docs/ASSETS.md` | Art pipeline, style contract, look strings, Habbo comparison |
| `docs/STACK.md` | Stack decisions (TS, Colyseus, Postgres, etc.) |
| `docs/BUSINESSES.md` | Playable business system design (reference, not committed) |
| `data/research/` | Full research reports with source/confidence tables |
