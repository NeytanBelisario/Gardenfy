# Plano oficial de desenvolvimento — Gardenfy

> Fonte única dos próximos desenvolvimentos, a partir de 09/11/2026. Visualização: [plano-oficial.html](plano-oficial.html) (abrir no navegador). Os dois arquivos são atualizados juntos.
>
> O [ROADMAP.md](ROADMAP.md) continua como histórico do que já foi entregue até a 1.1. Daqui em diante, ordem de versões, escopo e ideias novas ficam aqui.

## 1. Como usar este plano

- **Ideia nova:** entra primeiro na [Caixa de ideias](#7-caixa-de-ideias) com o status `ideia`. Só ganha versão depois de passar pela análise (valor, custo, dependências e riscos).
- **Status possíveis:** `ideia` → `analisada` → `planejada (versão)` → `em andamento` → `entregue` | `descartada`.
- **Uma versão só começa** quando o usuário pedir explicitamente. Este plano não autoriza implementar antecipadamente (regra do AGENTS.md).
- **Mudança de ordem ou de escopo:** atualize este arquivo e o HTML no mesmo commit, registrando a data e o motivo em [Histórico de decisões](#9-histórico-de-decisões).
- **Ao entregar:** marque como `entregue`, ligue o PR e as notas em `docs/releases/`, e mantenha [HANDOFF.md](HANDOFF.md) como diário das sessões.

## 2. Versionamento

A sugestão original era `1.x` (feature) → `1.x.x` (ajuste da feature) → `1.x.x.x` (ajuste mínimo). A intenção está mantida, mas **o quarto número não é usado**:

- `package.json`/npm exige semver de três partes, e `1.1.1.1` quebra `npm`.
- No iOS, `CFBundleShortVersionString` aceita no máximo três números.
- O `runtimeVersion` segue `appVersion`: um update OTA só chega a quem tem a mesma versão. Por isso o "ajuste mínimo" já tem um lugar natural, que é o OTA.

| Nível | Formato | Quando | Como sai |
|---|---|---|---|
| **Marco** | `X.0.0` | Mudança grande de produto ou incompatível (ex.: lançamento público na Play Store) | Build novo (AAB/APK) |
| **Feature** | `1.X.0` | Uma feature nova do plano, ou um conjunto coerente de features | Build novo, `versionCode` +1 |
| **Ajuste** | `1.x.Y` | Ajustes e correções de features que já existem, inclusive quando muda código nativo ou dependência | Build novo, `versionCode` +1 |
| **Ajuste mínimo** | `1.x.y · OTA n` | Texto, cor, layout, correção só em JavaScript | `eas update --channel production`, sem mudar a versão; registrado nas notas da versão como "OTA n" |

Regras complementares:

- `versionCode` do Android aumenta a cada build distribuído, nunca volta.
- Features ficam numa `feat/<nome>` (ou `release/1.X.0`, como na 1.1.0) com PR para `develop`. A promoção para `main` acontece por versão.
- Um ajuste mínimo que precisa de dependência nativa deixa de ser OTA e vira `1.x.Y`.

## 3. Linha do tempo

| Versão | Tema | Status | Tamanho |
|---|---|---|---|
| **1.1.0** | Dia a dia: Para hoje, rega rápida, barras, sequência, lembretes | `entregue` em `develop` (validação no celular na 1.6) | — |
| **1.1.1** | Ajustes da 1.1: telas estreitas, avisos do web | `entregue` em `develop` | P |
| **1.2.0** | Cuidados para qualquer espécie (estimativa por IA + catálogo maior) | `entregue` em `develop`, função ativa em produção | M |
| **1.3.0** | Interface e base de produto (design system, onboarding, acessibilidade, animações) | `entregue` em `develop` | M |
| **1.3.1** | Privacidade e estabilidade (política, "Seus dados", fotos sem metadados, tela de erro) | `em andamento` (falta só a revisão da política; o Sentry entrou na 1.3.4) | P |
| **1.3.2** | Página da planta: timer de rega, luz/adubação e histórico em linha do tempo | `entregue` em `develop` ([PR #34](https://github.com/NeytanBelisario/Gardenfy/pull/34)) | P |
| **1.3.3** | Tela do jardim: topo com degradê, atalhos, cards com próxima rega e timer, ordem por urgência | `entregue` em `develop` ([PR #35](https://github.com/NeytanBelisario/Gardenfy/pull/35)) | P |
| **1.3.4** | Relatório de falhas com o Sentry, sem dados pessoais | `concluída` em `fix/sentry-1.3.4`; PR para `develop` | P |
| **1.4.0** | Conta e sincronização (login, backup na nuvem, exclusão de conta) | `em andamento` ([pendências](releases/1.4.0.md)) | G |
| **1.4.1** | Login com Google como opção de acesso à conta | `em preparação` ([pendências](releases/1.4.1.md)) | P |
| **1.5.0** | Pontos, conquistas e perfil | `em andamento` (branch inclui a 1.4) | G |
| **1.5.1** | Meu espaço, foto Google e refinamento visual da rotina | ajuste visual aprovado e integrado em `develop` pelo PR #38 ([notas](releases/1.5.1.md)) | P |
| **1.5.2** | Evolução da planta, agenda e visão geral | escopo local aprovado e integrado pelo PR #39. IA e créditos seguem em definição ([notas](releases/1.5.2.md)) | M |
| **1.5.3** | Agenda de cuidados | integrada pelo PR #40 ([notas](releases/1.5.3.md)) | P |
| **1.5.4** | Rotina, agenda e evolução | integrada pelo PR #41 ([notas](releases/1.5.4.md)) | P |
| **1.5.5** | Correções e ajustes de interface | integrada pelo PR #43 ([notas](releases/1.5.5.md)) | P |
| **1.5.6** | Adicionar plantas com a foto em primeiro lugar e Recompensas em breve | integrada pelo PR #44 ([notas](releases/1.5.6.md)) | P |
| **1.6.0** | Saúde da planta (análise por foto) | `em andamento`: telas prontas na branch e servidor publicado, com a análise ligada para testes ([notas](releases/1.6.0.md)) | G |
| **2.0.0** | Lançamento na Play Store + Gardenfy Plus (planos pagos, teste grátis) | `planejada (2.0.0)` | G |
| **2.1.0** | Ranks e ligas | `planejada (2.1.0)` | M |
| **2.2.0** | Floriculturas parceiras (piloto de kits e pedidos) | `analisada` | G |

Tamanho: **P** é cerca de uma semana de trabalho, **M** de duas a três semanas e **G** um mês ou mais, com sessões no ritmo atual. É uma ordem de grandeza para comparar as versões, não um prazo.

### Por que essa ordem

1. **A IA de cuidados (1.2) vem primeiro** porque reaproveita a infraestrutura Supabase que já existe e faz as barras funcionarem para qualquer espécie. Sem isso, moedas e rotina recompensam só quem tem uma das quatro espécies com ficha.
2. **A interface (1.3) vem antes da conta** porque login, perfil, loja de moedas e planos são muitas telas novas. Com componentes e onboarding prontos, elas saem consistentes e mais rápido.
3. **A conta (1.4) é a base de quase tudo:** moedas e ranks precisam de saldo no servidor (no aparelho dá pra manipular), planos pagos precisam associar a compra a alguém, e a sincronização evita perder dados ao trocar de celular.
4. **Moedas (1.5) antes da Saúde (1.6):** uma economia que já está rodando dá à análise de saúde uma forma de controlar o custo (créditos e moedas) sem depender de pagamento.
5. **Play Store e planos pagos juntos (2.0):** o Google Play Billing só funciona com o app distribuído pela Play. O teste fechado deve começar já na 1.4 (ver [requisitos da Play](#61-play-store)).
6. **Ranks (2.1) e floriculturas (2.2) depois do lançamento:** ranking precisa de base de usuários para ter graça, e floricultura exige parceria, logística e questões legais. Os dois dependem de usuários reais.

## 4. Fechamento da 1.1

### 1.1.0 — `entregue` em `develop`

Integrada em `develop` pelo [PR #26](https://github.com/NeytanBelisario/Gardenfy/pull/26) (detalhes em [releases/1.1.0.md](releases/1.1.0.md)). APK, validação no celular e promoção para `main` ficam para a 1.6 (ver [testes adiados](#testes-adiados-até-a-16)).

### 1.1.1 — `entregue` em `develop`

Branch `release/1.1.1`, notas em [releases/1.1.1.md](releases/1.1.1.md).

- [x] Layout em celulares estreitos: `useCompactLayout` (largura lógica < 380, considerando fonte ampliada), paddings menores, botão da barra virando ícone, título e estado menores, botões de registro empilhados.
- [x] Limpeza dos avisos `shadow*` (agora `boxShadow`) e `pointerEvents` (agora estilo) no web.
- [x] Adubação: a frase "Última adubação" fica como está; frequência própria volta para a Caixa de ideias (avaliar depois da 1.2).

### Testes adiados até a 1.6

Decisão de 10/11/2026: as versões 1.1.0 a 1.5.0 seguem sem APK nem validação no celular. Cada versão continua passando por `npm run check` (typecheck, lint e testes automatizados); a validação completa no aparelho acontece na 1.6, cobrindo tudo o que foi entregue desde a 1.1.0. Até lá, nada é promovido para `main` nem publicado como release.

## 5. Features planejadas

### 1.3.2 — Ajustes da página da planta

Autorizada em 13/11/2026 após análise da referência visual enviada pelo usuário e refinada com ele no web local. Entregue: foto e nome lado a lado com lápis de edição, próxima rega com data e timer de dias em segmentos (contagem pelo calendário, sem leitura de umidade), datas relativas, Luz com status por adequação e local em frase, Adubar com a última data, histórico recolhível em linha do tempo com Rotina. Diferencia frequência pessoal, referência curada e estimativa da IA. Não inclui previsão de adubação ou avaliação de saúde. Notas: [releases/1.3.2.md](releases/1.3.2.md). Sem promoção ou distribuição automática. Integrada em `develop` pelo PR #34.

### 1.3.3 — Tela do jardim

Autorizada em 13/11/2026 depois da 1.3.2, com o mesmo fluxo de revisão visual no web local. Entregue: topo com degradê, ícone e nome do jardim com lápis de edição e total de cuidados registrados; atalhos "Adicionar planta" e "Identificar por foto"; seção "Plantas do jardim" com contador; cards com foto, selo de situação, próxima rega, timer compacto, botão de rega e chip de luz; lista ordenada por urgência de rega (quem precisa de água primeiro) e busca a partir de 6 plantas. Timer e textos de rega compartilhados com a página da planta (`CycleTimer`, `waterPresentation`); `CareMeter` e `PlantWaterIndicator` removidos. Sem novas medições: o timer continua sendo contagem pelo calendário. Notas: [releases/1.3.3.md](releases/1.3.3.md). Integrada em `develop` pelo PR #35.

### 1.3.4 — Relatório de falhas (Sentry)

Pedida em 16/11/2026, depois de o usuário criar a conta no Sentry; fecha a parte de monitoramento da 1.3.1. Entregue: `@sentry/react-native` com plugin e configuração do Metro para source maps, `initMonitoring` no layout raiz e `reportError` da tela de erro enviando ao Sentry. Só falhas: sem IP, sem desempenho, sem replay e sem rastros do console. Liga apenas fora do desenvolvimento e com `EXPO_PUBLIC_SENTRY_DSN`. Política e tela "Seus dados" atualizadas. Métricas de uso anônimas continuam fora. Dependência nativa: exige build novo (`versionCode` 5). Notas: [releases/1.3.4.md](releases/1.3.4.md).

Cada feature tem objetivo, escopo da primeira entrega, o que fica fora, arquitetura, riscos e o que é preciso do usuário.

### 1.2.0 — Cuidados para qualquer espécie

> **Status (10/11/2026): `entregue` em `develop` ([PR #29](https://github.com/NeytanBelisario/Gardenfy/pull/29)).** Código (notas em [releases/1.2.0.md](releases/1.2.0.md)): função `estimate-care`, tabela `care_estimates`, `CareEstimate` salvo na planta, sincronização em segundo plano, selo "Estimativa da IA" e 30 fichas curadas. Deploy feito em 10/11/2026: migração `care_estimates` aplicada, função `estimate-care` publicada e testada com chamadas reais (espécie conhecida, resposta vinda do cache e espécie inexistente com `known: false`). Diferença do escopo original: em vez de um cache separado no AsyncStorage, a estimativa fica salva na própria planta (`careEstimate`), o que faz Para hoje, lista do jardim e lembretes usarem a estimativa sem nova chamada.

**Objetivo:** as barras de Água e Luz funcionarem para qualquer espécie identificada pelo Pl@ntNet, não só para as quatro que têm ficha.

**Escopo:**
- Tipo `CareEstimate` (`scientificName`, `wateringDays {min,max}`, `lightFit`, `source: 'ai'`, `model`, `generatedAt`) e parser validador: dias inteiros de 1 a 60, `min ≤ max`, só `ideal|ok|poor`.
- Edge Function `estimate-care`: recebe só `{ scientificName, commonName? }`. Reaproveita `consumeQuota` com orçamento diário próprio (`gemini-global:<dia>`). Usa Gemini Flash-Lite com `responseSchema` e temperatura 0, e pode responder "desconhecida". A resposta é validada de novo no servidor.
- Tabela `care_estimates` como cache compartilhado por espécie: cada espécie custa uma chamada no total, não uma por usuário.
- Cliente: `careEstimateService.ts`, cache em AsyncStorage e `getCareReference(plant)` usada em `watering.ts`, `light.ts` e `LightSpotDialog.tsx`.
- **Prioridade na barra:** intervalo definido pelo usuário → ficha curada → estimativa da IA → "sem dados".
- Selo **"Estimativa da IA"** e o texto "referência da espécie, não medição".
- Ampliar as fichas curadas com as espécies mais comuns (meta inicial: 20 a 30).

**Fora:** a IA não gera texto de cuidado e não lê a foto (a foto continua só identificando a espécie).

**Riscos:** a IA errar a faixa (mitigado pelo intervalo editável e pelo selo), cota do plano free e mudança nos termos do Gemini.

**Precisa do usuário:** chave Gemini do AI Studio num projeto sem faturamento, cadastrada como secret `GEMINI_API_KEY`; ok para `supabase db push` e para o deploy da função; aceitar que o plano free pode usar as requisições para treino (só vai o nome da espécie).

### 1.3.0 — Interface e base de produto

> **Status (10/11/2026): `entregue` em `develop`** ([PR #30](https://github.com/NeytanBelisario/Gardenfy/pull/30)); a parte de privacidade e estabilidade segue na 1.3.1 (branch `release/1.3.1`, notas em [releases/1.3.1.md](releases/1.3.1.md)). Feito na 1.3.0, mantendo a identidade visual atual (decisão do usuário). Feito: tokens e componentes base ([DESIGN.md](DESIGN.md)), primeiros passos na tela inicial, alvos de 48 dp, toast de Desfazer adaptado ao leitor de tela e animações leves que respeitam "reduzir movimento". Monitoramento e política de privacidade dependem do usuário e viram uma 1.3.1. Notas em [releases/1.3.0.md](releases/1.3.0.md).

**Objetivo:** deixar o app com cara de produto antes de crescer em número de telas, e cumprir o básico que a loja exige.

**Escopo:**
- **Design system:** tokens de cor, espaçamento e tipografia num só lugar e componentes base (botão, card, chip, sheet, estado vazio, estado de erro), migrando as telas atuais.
- **Onboarding** em três passos: criar o primeiro jardim, adicionar uma planta (foto ou catálogo) e ativar lembretes.
- **Acessibilidade:** passada com TalkBack, alvos de 48 dp, contraste e fonte ampliada (pendências que vêm da 1.0).
- **Monitoramento:** relatório de falhas (ex.: Sentry, que tem plano free) e métricas de uso anônimas e mínimas (retenção D1/D7, plantas por usuário, regas por semana) para saber se o app está funcionando.
- **Privacidade:** política de privacidade publicada (URL obrigatória na Play) e tela "Seus dados".
- Animações leves de feedback: rega, sequência e conclusão do Para hoje.

**Fora:** tema escuro completo (avaliar), tablet e iOS.

**Precisa do usuário:** direção visual (referências, paleta, se a logo segue igual), conta no serviço de monitoramento e texto/aceite da política de privacidade.

### 1.4.0 — Conta e sincronização

**Objetivo:** dados que não se perdem e uma identidade para moedas, perfil e compras.

**Escopo:**
- **Supabase Auth:** cadastro com nome de usuário, e-mail e senha; entrada por e-mail e senha e recuperação por código. Login **opcional**: o app continua funcionando localmente sem conta.
- **Modelo:** tabelas `profiles`, `gardens`, `plants`, `care_events` e `plant_photos` (Storage) com RLS por `auth.uid()`.
- **Sincronização offline-first:** o aparelho continua sendo a fonte da verdade no uso. As mudanças vão para uma fila e sobem quando há rede. Conflito resolvido por `updatedAt` (último a gravar vence), com eventos de cuidado só acrescentados, nunca sobrescritos.
- **Migração:** ao criar a conta, o que já está no aparelho sobe para a nuvem sem perda (com teste de migração).
- **Exclusão de conta** dentro do app e por um link na web (exigência da Play).
- Notificações continuam locais.

**Riscos:** é a mudança mais delicada do plano (persistência). Pede testes de migração e de conflito e um plano de rollback. No Supabase free, o projeto pausa depois de uma semana sem atividade e os limites de banco e Storage são baixos. Para produção, avaliar o plano Pro.

**Precisa do usuário:** configurar o envio de e-mail de autenticação no Supabase e confirmar a assinatura definitiva do Android (pendência que vem da 1.0).

**Paralelo:** criar a conta de desenvolvedor da Play e começar o **teste fechado** nesta versão.

### 1.5.0 — Pontos, conquistas e perfil

Primeira etapa: progresso no Perfil com cuidados registrados, sequência e marcos calculados a partir do acervo do aparelho. O saldo no servidor depende da base de contas e da sincronização de cuidados.

**Implementação local:** o Perfil mostra o saldo único de pontos e abre Recompensas. Cada rega devida ou atrasada vale 2 pontos (até cinco plantas por dia), e concluir as regas do dia libera um bônus de 5 pontos. O catálogo de personalizações saiu na 1.5.6 e a tela mostra Em breve. A conta e a sincronização dos pontos ficam para integração com o histórico de cuidados.

**Proposta original para referência:**
- **Duas moedas, papéis diferentes:**
  - **XP** (não se gasta): define o nível do perfil.
  - **Sementes** 🌱 (se gastam): a moeda de troca.
- **Como ganhar (regras do servidor, com limite diário):**
  - Regar uma planta que **estava devida** hoje. Regar fora do dia não dá nada, para não recompensar regar demais.
  - Concluir o Para hoje.
  - Marcos de sequência (7, 30 e 100 dias).
  - Primeiro jardim, primeira planta, espécie nova no jardim.
  - Missões semanais simples.
- **Livro-razão no servidor:** tabela `coin_transactions` só de inserção, gravada por uma Edge Function que valida a regra e o limite. Saldo é a soma. Offline, os eventos vão para a fila e a recompensa é confirmada ao sincronizar.
- **Onde gastar (necessário para a moeda ter valor):** temas de jardim, vasos ilustrados, molduras de perfil, créditos extras de análise de saúde (1.6) e, no futuro, cupons de parceiros (2.2).
- **Conquistas e perfil:** medalhas, nível, sequência, número de plantas, "jardineiro desde".
- **Sementes não são vendidas** na primeira entrega. Vender moeda virtual obriga a usar o Play Billing e aproxima de regras de loot box. Fica para avaliar depois do 2.0.

**Riscos:** fraude (regas falsas). Mitigação: só a rega devida rende, há teto diário e a regra está no servidor. Também existe o risco de a recompensa substituir a motivação real: a moeda deve reforçar o cuidado, não virar o objetivo.

**Proposta inicial:** valores, preços e primeiro catálogo estão nas [notas da 1.5.0](releases/1.5.0.md). O [mockup](mockup-recompensas.html) testa um saldo único de pontos para a rega devida, o bônus do dia e as trocas. A arte final e a integração com a conta ainda estão pendentes.

### 1.6.0 — Saúde da planta

**Objetivo:** uma aba **Saúde** onde a pessoa fotografa qualquer planta (inclusive uma que achou na rua) e recebe possíveis problemas e como ajudar.

**Escopo:**
- Fluxo separado da identificação: foto → possíveis problemas (pragas, fungos, falta ou excesso de água, queimadura de sol, deficiência de nutrientes) → confiança **qualitativa** (provável, possível) → o que fazer → quando procurar ajuda.
- **Provedor (decidir no início da versão):**
  - **Gemini com visão:** barato, genérico, risco maior de alucinação.
  - **Kindwise plant.health:** especializado, pago por chamada.
  - Verificar se o Pl@ntNet oferece algo para doenças.
  - Comparar qualidade com 5 a 10 fotos reais, para poupar a cota do Gemini (decisão de 29/12/2026). Gemini primeiro; Kindwise só se a qualidade não bastar.
- Edge Function `analyze-health` com cota por usuário. Exige conta.
- Histórico de análises por planta. Opção de vincular a uma planta do jardim.
- **Cota:** 5 análises básicas grátis por mês. A completa (até 3 fotos, evolução e plano de recuperação) usa 1 crédito, trocado por 60 pontos, até 4 por mês. Valores ajustáveis em `garden_analysis_settings`. Venda de créditos e Plus ficam para a 2.0.
- Botão único de escanear: usa as grátis primeiro e depois 1 crédito. Intervalo sugerido de 7 dias.
- A diferença entre básica e completa é a profundidade. A básica também precisa ser confiável.
- Aviso claro de que é estimativa da IA e não diagnóstico definitivo, seguindo a regra do AGENTS.md de separar estimativa de medição.

**Mudança de decisão:** a 1.0 tirou o diagnóstico de doenças e os percentuais derivados da foto. Esta versão traz o diagnóstico de volta como **feature explícita e opcional**, sem reintroduzir os percentuais de água e luz tirados da foto. Atualizar a regra correspondente no AGENTS.md quando a versão começar.

**Precisa do usuário:** de 5 a 10 fotos reais para o teste e orçamento mensal de IA.

### 2.0.0 — Play Store + Gardenfy Plus

**Objetivo:** lançamento público e primeira receita.

**Escopo:**
- **Loja:** AAB pelo EAS, ficha da loja (textos, capturas, ícone, vídeo opcional), formulário de Segurança de dados, classificação etária, política de privacidade, link de exclusão de conta e `targetSdk` exigido no ano.
- **Gardenfy Plus:** assinatura mensal e anual com **teste grátis de 7 dias** (oferta do Play Billing).
- **Integração:** RevenueCat (`react-native-purchases`, com plano free até um teto de receita) ou `react-native-iap`. Webhook grava o direito (`entitlements`) no Supabase, e o servidor é quem decide o que está liberado.
- **O que o Plus libera (proposta):** mais análises de saúde, temas exclusivos, mais fotos por planta e estatísticas avançadas. **Não colocar atrás do pagamento:** cuidados, lembretes, barras, sincronização básica. Isso é o que faz a pessoa ficar.
- Tela de planos, restaurar compras e gerenciar assinatura.

**Riscos:** reprovação na revisão da Play (dados e permissões), taxa da Play (15% no primeiro milhão anual, conferir na época) e obrigações fiscais da receita.

**Precisa do usuário:** conta de desenvolvedor da Play (taxa única), perfil de pagamentos (merchant), testadores para o teste fechado, preços e o que entra no Plus.

### 2.1.0 — Ranks e ligas

**Escopo:**
- **Ligas semanais** por XP em grupos pequenos (cerca de 30 pessoas parecidas), com subida e descida de divisão. Evita o ranking global, onde só os primeiros se motivam.
- **Amigos:** seguir por código ou link e ver a sequência dos amigos.
- **Perfil público opcional:** desligado por padrão (LGPD e menores de idade), com apelido e sem nome real obrigatório.
- Prêmio semanal em sementes e medalhas de liga.

**Riscos:** trapaça (mitigada pelas regras de XP do 1.5), moderação de apelidos e avatares, e privacidade.

**Precisa do usuário:** confirmar se quer o aspecto social (amigos) ou só ligas anônimas.

### 2.2.0 — Floriculturas parceiras (`analisada`)

**Objetivo:** do "quero essa planta" ao "pedido pronto": kits com planta, vaso e substrato montados por uma floricultura parceira.

**Em três fases, para validar antes de investir:**
1. **Piloto sem pagamento no app:** uma ou duas floriculturas locais, um catálogo curado de kits (tabela `partner_kits`) e um botão "Pedir" que abre o WhatsApp do parceiro com a mensagem pronta. Medir cliques e pedidos.
2. **Catálogo dos parceiros:** painel simples para o parceiro cadastrar kits, cupons pagos com sementes e comissão por pedido.
3. **Checkout no app:** só se a fase 2 der certo. Envolve intermediação de pagamento (ex.: split de pagamento), nota fiscal, logística e responsabilidade de marketplace (CNPJ, termos).

**Precisa do usuário:** contatos de floriculturas, modelo de ganho (comissão ou assinatura do parceiro) e, a partir da fase 3, estrutura jurídica.

### Contínuo — Melhorias de interface

Cada versão `1.x.Y` e cada OTA pode trazer ajustes de interface. Itens grandes (redesenho de tela, navegação nova) entram na feature mais próxima. A base dessas melhorias é a 1.3.

## 6. Requisitos transversais

### 6.1 Play Store

- Contas pessoais novas precisam de **teste fechado com pelo menos 12 testadores por 14 dias seguidos** antes de liberar a produção (regra vigente desde 2023, conferir na época). Por isso o teste fechado começa na 1.4.
- O Play Billing só funciona com o app instalado pela Play (faixa interna ou fechada para testar).
- Itens obrigatórios: política de privacidade, Segurança de dados, exclusão de conta (no app e na web), classificação de conteúdo e `targetSdk` atualizado.

### 6.2 Privacidade e LGPD

- Mínimo de dados: apelido, e-mail (login) e dados do jardim. Foto só quando a pessoa envia.
- Consentimento para métricas, perfil público desligado por padrão, exportação e exclusão de dados.

### 6.3 Custos (conferir na época)

| Serviço | Plano inicial | Atenção |
|---|---|---|
| Supabase | Free | Pausa por inatividade e limites de banco e Storage. Pro quando houver usuários reais. |
| Pl@ntNet | Free (500 identificações/dia) | Cota compartilhada pelo app (limite interno de 450/dia) |
| Gemini | Free (Flash-Lite) | Limites por minuto e por dia. Requisições podem ser usadas para treino. |
| Análise de saúde | A definir | Custo por chamada se for um provedor especializado |
| RevenueCat | Free até um teto de receita | — |
| Play Console | Taxa única | — |

### 6.4 Segurança

- Nenhuma chave no app (`EXPO_PUBLIC_*` é pública). Toda IA ou API paga passa por Edge Function, com cota.
- Regras de moedas, XP e direitos do Plus ficam sempre no servidor.

## 7. Caixa de ideias

Toda ideia nova entra aqui. Depois da análise, ganha versão na linha do tempo.

| Data | Ideia | Status | Versão | Notas |
|---|---|---|---|---|
| 29/12/2026 | Escanear a planta para ver a situação, com análise completa por créditos | `em andamento` | 1.6.0 | Escaneamento sugerido a cada 7 dias. Compra com dinheiro na 2.0 |
| 29/12/2026 | Novo catálogo de Recompensas | `ideia` | — | Tela em breve desde a 1.5.6. Créditos de análise da 1.6 são candidatos |
| 29/12/2026 | Escanear planta em destaque ao adicionar plantas | `em andamento` | 1.5.6 | Câmera e galeria a um toque. Catálogo passa a ser a segunda opção |
| 29/12/2026 | Criar e editar jardim em painel, com foto de capa, 12 ícones e 6 cores | `em andamento` | 1.5.5 | Substitui a página de criação e a janela de edição |
| 29/12/2026 | Lembretes de rega ligados ou desligados por jardim | `em andamento` | 1.5.5 | Um único aviso diário. Horário por jardim ficou de fora |
| 29/12/2026 | Luz padrão do jardim para as próximas plantas | `em andamento` | 1.5.5 | Não altera plantas que já estão no jardim |
| 29/12/2026 | Conquistas com progresso e resgate de pontos | `em andamento` | 1.5.5 | Cartão e painel em Meu espaço, com pontos únicos por conquista |
| 29/12/2026 | Painel Perfil e configurações no avatar | `em andamento` | 1.5.5 | Conta, lembretes, privacidade e ajuda. Meu espaço fica com progresso e atividade |
| 29/12/2026 | Agenda de cuidados em painel único, com histórico e filtro por jardim | `em andamento` | 1.5.5 | Substitui a página, a aba do jardim e o histórico de Meu espaço. Visão mensal fica para o Plus |
| 29/12/2026 | Aviso de conta não encontrada na recuperação de senha | `em andamento` | 1.5.5 | Edge Function `account-exists`, com limite de consultas |
| 29/12/2026 | Login, cadastro, recuperação e dados da conta no painel | `em andamento` | 1.5.5 | Antecipado a pedido do usuário. A sincronização entra no painel ao integrar o PR #42 |
| 28/12/2026 | Ligar o Para hoje à agenda | `em andamento` | 1.5.4 | Atalho para a agenda e próxima data após concluir as regas, com capas dos jardins mantidas |
| 28/12/2026 | Refinar agenda, resumo e comparação de fotos | `em andamento` | 1.5.4 | Data preservada ao voltar da planta, resumo com prioridades e álbum em grade |
| 21/12/2026 | Redesenhar a agenda de cuidados conforme referência | `entregue` | 1.5.3 | Agenda semanal, atalho Hoje e cartões de cuidados integrados em develop |
| 20/12/2026 | Análises de plantas com IA e benefícios de assinatura | `ideia` | — | Proposta para a 1.5.2 refinada pelo usuário. Por enquanto, acesso nas telas de jardim/planta; inclusão em Recompensas adiada. Saúde segue planejada para 1.6 e cobrança para 2.0 até definição do escopo |
| 20/12/2026 | Análise completa do jardim, evolução por fotos e agenda Free/Plus | `em andamento` | 1.5.2 | Álbum com comparação manual, resumo por planta e jardim, agenda diária e semanal gratuitas e visão mensal com filtro por jardim para Plus. Análise de fotos por IA, previsões por IA e regras de créditos em definição |
| 10/12/2026 | Usar um único saldo de pontos nas recompensas | `em andamento` | 1.5.0 | Implementado no aparelho, integração com a conta pendente |
| 07/12/2026 | Melhorar mensagens de acesso e opções de tentar novamente, trocar conta e voltar ao jardim | `ideia` | — | Candidata a um ajuste curto de contas |
| 07/12/2026 | Mostrar métodos de acesso no Perfil e orientar quem já tem conta com o mesmo e-mail | `ideia` | — | Depende de validar no Supabase a identidade da conta existente |
| 07/12/2026 | Mostrar estado e horário da última sincronização, com ação de tentar novamente | `ideia` | — | Depende da sincronização da 1.4.0 |
| 08/11/2026 | Estimativa de cuidados por IA a partir do Pl@ntNet | `entregue` | 1.2.0 | Função ativa em produção desde 10/11 |
| 09/11/2026 | Login / conta persistente | `planejada` | 1.4.0 | Base de moedas, ranks e planos |
| 09/11/2026 | Sistema de moedas e recompensas | `planejada` | 1.5.0 | XP + Sementes, livro-razão no servidor |
| 09/11/2026 | Planos pagos e teste grátis | `planejada` | 2.0.0 | Depende da Play Store |
| 09/11/2026 | Ranks e engajamento do perfil | `planejada` | 1.5.0 (perfil) / 2.1.0 (ligas) | Perfil e medalhas antes, ligas depois do lançamento |
| 09/11/2026 | Aba de saúde da planta | `planejada` | 1.6.0 | Muda a decisão da 1.0 sobre diagnóstico |
| 09/11/2026 | Integração com floriculturas (kits prontos) | `analisada` | 2.2.0 | Piloto via WhatsApp primeiro |
| 09/11/2026 | Melhorias de interface | `planejada` | 1.3.0 + contínuo | — |
| — | Frequência própria de adubação | `ideia` | depois da 1.2 | 10/11: mantida só a frase "Última adubação"; avaliar com a referência por espécie da 1.2 |
| 13/11/2026 | Reorganizar detalhes da planta conforme referência visual | `entregue` em `develop` (PR #34) | 1.3.2 | Timer de rega em segmentos; histórico em linha do tempo; sem novas medições |
| 13/11/2026 | Reorganizar a tela do jardim conforme referência visual | `entregue` em `develop` (PR #35) | 1.3.3 | Ordem por urgência de rega; timer compartilhado com a página da planta |
| 13/11/2026 | Estatísticas do jardim (regas por semana, sequência, histórico agregado) | `ideia` | — | Surgiu na análise da tela do jardim; avaliar junto do Plus (estatísticas avançadas) |
| 13/11/2026 | "Esta semana no jardim": agenda de 7 dias com as regas previstas | `ideia` | — | Sugestão para preencher jardins com poucas plantas; calculada pelas frequências, sem dado novo. A 1.3.3 foi fechada sem ela |

Modelo para uma ideia nova:

```text
| dd/mm/aaaa | <ideia em uma frase> | ideia | — | <origem, contexto, dúvidas> |
```

## 8. Pendências do usuário (visão geral)

| Quando | O que |
|---|---|
| 1.3.1 | Revisar a [política de privacidade](PRIVACY.md) |
| 1.3.4 | Bloquear IP no painel do Sentry (DSN e token já estão no EAS) |
| 1.4.0 | Provedor de e-mail do Supabase Auth, assinatura Android definitiva, conta Play Console e 12+ testadores |
| 1.5.0 | Revisar a proposta de economia e a arte dos cosméticos antes da publicação |
| 1.6.0 | Escolha do provedor de saúde, orçamento de IA e validação no celular de tudo desde a 1.1.0 |
| 2.0.0 | Merchant da Play, preços e conteúdo do Plus |
| 2.2.0 | Floriculturas parceiras e modelo de comissão |

## 9. Histórico de decisões

- **29/12/2026** — Usuário abriu a 1.5.5 para correções e ajustes de interface, começando por Conquistas. A barra segue a sequência atual, e não a melhor, para não prometer um marco antes da hora.

- **29/12/2026** — Análise completa passa a usar o mesmo modelo da básica, porque o 3.8 Flash estourou o tempo nos testes. A diferença fica na profundidade: mais fotos, evolução e plano.
- **29/12/2026** — Usuário autorizou ligar a análise e testar em produção. As instruções da IA foram ajustadas após o primeiro teste real ([resultado](releases/1.6.0.md#teste-real-de-29122026)).
- **29/12/2026** — Usuário autorizou publicar a migração e a função da Saúde no Supabase, com a análise desligada até o teste com fotos.
- **29/12/2026** — Usuário enviou referências das telas de Início, Jardim e Planta e pediu a implementação. Intervalo de 7 dias no lugar das 48 horas do desenho, que passariam do limite mensal. Selo da IA só no resultado, e a aba Agenda do desenho não voltou.
- **29/12/2026** — Usuário aprovou a Saúde com análise básica grátis e completa por créditos, reduziu o teste para 5 a 10 fotos e pediu só o servidor, porque fará as telas. A implementação começa pelo Gemini: não há chave da Kindwise e a documentação da API dela não pôde ser consultada.
- **29/12/2026** — Preparação da 1.6 aberta com o comparativo de provedores. Kindwise e Gemini seguem para teste com fotos reais. Pl@ntNet tem rota de doenças, mas com lista limitada e sem orientação de cuidado.
- **29/12/2026** — Usuário considerou a 1.5 satisfatória e pediu para encerrar a série e preparar a 1.6. Os itens de Recompensas saíram até haver um novo catálogo; pontos e conquistas continuam.
- **29/12/2026** — Usuário apontou que adicionar por foto não aparecia de cara e aprovou o cartão Escaneie sua planta no topo, com a câmera e a galeria abrindo direto.
- **29/12/2026** — Usuário encerrou a 1.5.5 e pediu a integração em `develop` pelo PR #43. A tela Adicionar plantas fica para a 1.5.6.
- **29/12/2026** — Usuário aprovou criar e editar jardim em modal e incluiu, na mesma entrega, lembretes por jardim e luz padrão. Horário de aviso por jardim, ordem dos jardins e clima ficaram para depois.
- **29/12/2026** — Usuário não gostou da página e da aba exclusivas da agenda. Ela passa a ser um painel único com filtro por jardim e histórico. Mês · Plus sai da interface até existir, e o filtro por jardim deixa de ser benefício pago.
- **29/12/2026** — Usuário escolheu avisar "conta não encontrada" na recuperação de senha, ciente de que isso revela quais e-mails têm conta. A consulta tem limite por IP e por dia.
- **29/12/2026** — Usuário achou a tela de conta ruim e pediu um modal com o app ao fundo. O login novo foi antecipado para a 1.5.5, sem esperar o PR #42.
- **29/12/2026** — Usuário aprovou fazer primeiro o painel Perfil e configurações na 1.5.5 e deixar o login novo para depois do PR #42.

- **28/12/2026** — Usuário aprovou o resultado e encerrou a revisão da 1.5.4. PR #41 preparado para integração em `develop`. Android físico, sincronização do acervo e validação do Plus com conta real continuam pendentes.

- **28/12/2026** — Usuário confirmou a inclusão da Agenda, do Resumo e da Evolução na 1.5.4. A agenda mantém a seleção ao voltar da planta. O Resumo separa atividade semanal e cobertura do álbum. A comparação manual permanece na aba Evolução.

- **28/12/2026** — PR #40 integrado em `develop`. Usuário aprovou o ajuste da home para a 1.5.4 conforme os dois estados do mockup de Para hoje. A próxima rega fica no próprio cartão quando o dia está em dia.

- **22/12/2026** — Usuário pediu padronizar os lápis de edição de jardim e planta e encerrar os ajustes visuais da 1.5.3. PR #40 aguarda integração em `develop`.

- **21/12/2026** — Usuário encerrou a etapa visual da 1.5.2 e autorizou a 1.5.3, começando pelo redesign da agenda. PR #39 integrado em `develop` antes do início da nova versão. A visão mensal continua condicionada ao Plus.

- **21/12/2026** — Com o PR #38 integrado, o usuário autorizou continuar a 1.5.2. A primeira etapa reúne álbum local, agenda diária e semanal, visão mensal Plus e resumo de cuidados. Provedor e regras de uso da análise de fotos seguem pendentes. Saúde continua planejada para 1.6 e lançamento público para 2.0.

- **20/12/2026** — Usuário refinou a proposta da próxima etapa para evolução das plantas, análises, previsões, estatísticas e agenda Free/Plus. Pediu avaliar acesso por Análise completa no jardim e análises individuais nas plantas, com Plus ou créditos a definir. Inclusão em Recompensas adiada. Nesta etapa foram detalhadas propostas e dependências, incluindo fotos históricas próprias e datadas, sem iniciar implementação ou antecipar a cobrança/serviço de Saúde.

- **20/12/2026** — Usuário propôs para a próxima 1.5.2 mudar recompensas para análises de plantas com IA e benefícios exclusivos de assinatura, solicitando sugestões. Ideia registrada para definir o catálogo e as regras de acesso. Créditos por pontos e cota mensal Plus em análise, com custos e regras no servidor a definir. Escopo de implementação da 1.5.2 aguarda definição; planejamento de Saúde na 1.6 e cobrança na 2.0 preservado nesta análise.

- **20/12/2026** — Usuário aprovou o resultado e encerrou a etapa visual da 1.5.1. Continuidade registrada sem iniciar a próxima versão. PR #38 aguarda integração em `develop`; pendências da 1.4/1.5 no servidor e validação Android continuam abertas. Base de retorno `29550d5` preservada no remoto. Lançamento público permanece previsto para a 2.0.

- **20/12/2026** — Usuário aprovou experimentar em código a prancha visual de seis telas, com possibilidade de retornar ao layout anterior. Início, rotina, jardim, Meu espaço, recompensas e menu refinados na 1.5.1. Base `29550d5` preservada também em `origin/chore/backup-ui-before-redesign-1.5.1`. Dados reais, regras de cuidado, pontos e persistência continuam compatíveis. Revisão do usuário e Android pendentes.

- **20/12/2026** — Usuário autorizou repaginar Meu espaço com base na referência enviada e preparar a 1.5.1. Continuidade na branch da 1.5, PR #38 ainda aberto. Perfil usa sequência, pontos e cuidados reais, conquistas e histórico expansíveis. Leitura da foto ampliada para metadados e identidade Google. Integrações pendentes da 1.4/1.5 continuam abertas. Manifestos em 1.5.1, `versionCode` 7, sem release ou build.

- **20/12/2026** — Usuário pediu foto da conta Google no cabeçalho e menu lateral inspirado na referência enviada, pela esquerda. Ajuste da 1.5.0 com progresso e pontos locais, atalhos para os fluxos existentes e saída da conta. Revisão visual do usuário pendente.

- **10/12/2026** — O usuário aprovou implementar pontos com saldo no Perfil, ganhos no Para hoje e uma tela de Recompensas. A primeira etapa usa o armazenamento local dos jardins.

- **08/12/2026** — A pedido do usuário, `feat/account-sync-1.4.0` (PR #37) foi integrada por merge em `feat/profile-progress-1.5.0` (PR #38): a 1.5.0 segue com as contas da 1.4.0/1.4.1 incluídas, já que XP e Sementes dependem delas. Sem reescrita de histórico. Pendências da 1.4 (sincronização, migração do acervo e testes com Supabase de teste) continuam valendo.

- **07/12/2026** — Usuário delegou a proposta inicial de economia e interface da 1.5.0. Valores e catálogo foram registrados nas notas, com um mockup para experimentar o ciclo de ganhar e gastar Sementes.

- **07/12/2026** — Usuário decidiu pular a 1.4.2 e começar pela 1.5.0. As ideias de usabilidade continuam disponíveis para avaliação futura. A primeira etapa da 1.5.0 usa os dados locais para mostrar progresso no Perfil.

- **07/12/2026** — Versão da branch ajustada para 1.4.1, com pendências da 1.4.0 e 1.4.1 registradas nas notas de cada versão. Sugestões para um ajuste futuro ficam na Caixa de ideias.

- **07/12/2026** — Integração Google iniciada no PR de contas a pedido do usuário, com os testes de ponta a ponta e o fechamento da 1.4.0 pendentes.

- **07/12/2026** — Login com Google planejado para a 1.4.1, após o fechamento da 1.4.0. O fluxo por e-mail e senha continua disponível.

- **07/12/2026** — Início da 1.4.0 com cadastro por nome de usuário, e-mail e senha. O nome de usuário é de exibição. Validação no painel do Sentry fica para um build Android posterior.
- **16/11/2026** — Usuário criou a conta no Sentry e pediu a configuração como 1.3.4, em `fix/sentry-1.3.4` a partir de `develop` (`2c99623`, PR #35 da 1.3.3 já integrado). Configuração feita à mão em vez do `@sentry/wizard`, que exige login interativo. Somente relatório de falhas, sem IP, desempenho ou replay; métricas de uso ficam para depois. Versão 1.3.4 e `versionCode` 5; sem build ou OTA.
- **13/11/2026** — PR #34 (1.3.2) integrado em `develop` com autorização do usuário. 1.3.3 (tela do jardim) desenvolvida em `fix/garden-screen-1.3.3` a partir de `develop` (`94e8d5a`), com revisão visual do usuário no web local; ajustes pedidos: "Plantas do jardim" em vez de "Minhas plantas" e sem contagem de plantas no topo. Usuário fechou a 1.3.3 e autorizou integrar em `develop`. Versão 1.3.3 e `versionCode` 4 preparados; sem build ou OTA. Estatísticas e agenda da semana vão para a Caixa de ideias.
- **13/11/2026** — Usuário aprovou a proposta de reorganização da página da planta e autorizou desenvolver a 1.3.2. Implementação em `fix/plant-details-1.3.2`, partindo de `develop` (`cbb62d2`). O PR #32 permanece independente: documenta o APK anterior e não é dependência de código desta interface. Versão 1.3.2 e `versionCode` 3 preparados para futuro build; nenhum OTA ou build distribuído nesta tarefa. Primeira implementação revertida e refeita com revisão visual do usuário: o ciclo virou timer de dias em segmentos (em vez de barra de progresso), edição foi para um lápis junto ao nome e o histórico virou linha do tempo.

- **09/11/2026** — Plano criado. Versionamento em três números, com ajuste mínimo via OTA. Ordem: 1.2 IA de cuidados → 1.3 interface → 1.4 conta → 1.5 moedas → 1.6 saúde → 2.0 Play + Plus → 2.1 ligas → 2.2 floriculturas. Ranks divididos entre perfil (1.5) e ligas (2.1). Floriculturas depois do lançamento, começando por um piloto sem pagamento no app.
- **10/11/2026** — Testes no celular e APKs adiados até a 1.6, que valida tudo desde a 1.1.0; até lá cada versão passa só pelos checks automatizados. Versões seguem em sequência, com pergunta ao usuário sobre o PR para `develop` ao fim de cada uma. PRs #26 (1.1.0) e #27 (este plano) integrados em `develop`.
- **10/11/2026** — Adubação na 1.1.1: mantida a frase "Última adubação"; frequência própria fica como ideia para depois da 1.2.
- **10/11/2026** — 1.2.0: a estimativa da IA é salva na própria planta (`careEstimate`) em vez de um cache local separado; o cache compartilhado por espécie continua no Supabase (`care_estimates`). Modelo padrão `gemini-3.1-flash-lite`, configurável por `GEMINI_MODEL`.
- **10/11/2026** — 1.3.0 mantém a identidade visual atual. Onboarding como checklist "Primeiros passos" na tela inicial, derivado dos dados (nada é marcado à mão). Monitoramento e política de privacidade saem da 1.3.0 e vão para uma 1.3.1, quando o usuário tiver a conta e o texto.
- **10/11/2026** — 1.3.1 começa sem esperar a conta de monitoramento: o rascunho da política é escrito a partir do código, com aviso antes da primeira foto (em vez de um aceite geral na abertura do app), tela "Seus dados", remoção de metadados da foto no servidor e tela de erro com `reportError` pronto para o Sentry. Usuário pretende validar e ajustar a 1.3 em seguida.
- **10/11/2026** — Deploy da 1.2.0: chave Gemini cadastrada pelo painel do Supabase (o cadastro pela CLI no PowerShell gravou um valor diferente da chave), migração aplicada e `estimate-care` publicada e testada.
