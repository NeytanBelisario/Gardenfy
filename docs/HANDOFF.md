# Continuidade do trabalho

Atualize este arquivo ao encerrar sessões que mudem o estado do projeto. Não armazene credenciais ou configurações privadas.

## Sessão de 30/12/2026 — Cartão de Saúde da planta (1.6.0)

- Após testar no localhost, o usuário pediu e aprovou um novo cartão na página da planta: linha compacta no estilo de Luz e Adubação, com coração e botão "Analisar" com o ícone de escâner. O título passou de "Acompanhamento por foto" para "Saúde".
- TypeScript, lint e testes passaram. Chrome em 379 e 320 px, sem conta e sem análise. **Cartão com análise já feita ainda não conferido na tela.**
- O APK `73c921d1` não inclui esta mudança.

## Sessão de 29/12/2026 — APK da 1.6.0

- A pedido do usuário, [build EAS `73c921d1`](https://expo.dev/accounts/ydiony/projects/Gardenfy/builds/73c921d1-3663-4c61-81ba-01a73bb1f662) gerado de `4bb6134`, perfil `production`, versão 1.6.0 e `versionCode` 13. APK com 102.114.366 bytes, SHA-256 `a2e4684ff3bf2da7a6270393eaae4de17513be4d0511b87dcbea72a1bbb92b57`, cópia local em `%LOCALAPPDATA%/Gardenfy/builds/Gardenfy-1.6.0-4bb6134.apk`. Pacote, versão, Supabase e certificado conferidos, com a mesma assinatura do APK 1.5.4. **Instalação e uso no aparelho ainda não testados.**
- [PR #45](https://github.com/NeytanBelisario/Gardenfy/pull/45) pronto para revisão, sem integração. O usuário valida no aparelho e os ajustes vêm depois.
- **Cuidado ao atualizar do APK 1.5.4:** ele inclui o PR #42, que move os jardins de quem entra na conta para `@gardenfy/gardens:account:<id>`. A 1.6.0 lê só `@gardenfy/gardens`, então esses jardins aparecem vazios, sem serem apagados. Não desinstalar o app. A solução é integrar o PR #42 e gerar outro APK.

## Sessão de 29/12/2026 — Teste real da Saúde (1.6.0)

- **Análise ligada em produção** (`enabled = true`), com autorização do usuário. Só aparece em versões do app com as telas novas, ainda não lançadas.
- Teste real com até 15 chamadas, por uma conta temporária criada por SQL e já excluída. Resultados nas [notas](releases/1.6.0.md#teste-real-de-29122026). A chave usada é a do servidor, então `.env.health.local` só é necessário para o script local.
- Ajustes publicados: instruções mais rígidas, raciocínio "low", modelo reserva na completa e motivo técnico nos logs. Básica e completa confirmadas. A completa só respondeu depois de fechar o formato da resposta, e pelo Flash-Lite, que virou o padrão. Falta testar a comparação com análise anterior e 2 ou 3 fotos.
- Próximo passo: usuário testar no localhost com a própria conta, conferir a evolução em uma segunda análise e validar no Android.

## Sessão de 29/12/2026 — Publicação do servidor da Saúde (1.6.0)

- Com autorização do usuário, a migração `20261229210000_add_plant_health.sql` e a função `analyze-health` foram publicadas no Supabase de produção (`ukqsiclooawiqmttdobu`). **A análise continua desligada** (`enabled = false`).
- Conferido em produção sem conta: `get_health_access` responde desligado. Pontos, reserva de análise e as duas tabelas recusam o acesso. A função pede conta, inclusive com token inválido. Nenhuma análise com conta real foi feita.
- O push foi feito de uma cópia temporária com a `20261228230000` do PR #42. Até as duas branches se encontrarem em `develop`, qualquer `db push` precisa das migrações das duas.
- **Teste com o Gemini pendente:** falta `GEMINI_API_KEY` em `.env.health.local`. Neste PC, `health-photos/` (fora do Git) tem 6 fotos públicas do Wikimedia Commons: duas saudáveis, cochonilha, oídio, clorose e uma sem planta. Faltam falta ou excesso de água e queimadura de sol, de preferência com fotos do usuário.
- Próximo passo: rodar `scripts/health-compare.ts`, avaliar os resultados e ligar a análise.

## Sessão de 29/12/2026 — Telas da Saúde (1.6.0)

- Telas de Início, Jardim e Planta e painel de análise, na branch `feat/plant-health-1.6.0`, [PR #45](https://github.com/NeytanBelisario/Gardenfy/pull/45) em rascunho. Descrição em [HEALTH_API.md](HEALTH_API.md).
- `get_health_access` passou a responder sem conta, só com o estado do recurso e os limites. Política de privacidade e tela Seus dados atualizadas.
- TypeScript, lint e testes passaram. Chrome com Supabase simulado, em 390 e 320 px: análise básica e completa, erro com repetição pelo mesmo id, troca de pontos, histórico, exclusão, sem conta e servidor sem a função. Câmera, Android físico e Gemini real pendentes.
- Próximo passo: testar 5 a 10 fotos, publicar a migração e a função com autorização e ligar o recurso.

## Sessão de 29/12/2026 — Servidor da Saúde (1.6.0)

- Branch `feat/plant-health-1.6.0`. Migração `20261229210000_add_plant_health.sql`, função `analyze-health` e serviços em `src/features/plant-health`. Detalhes em [HEALTH_API.md](HEALTH_API.md).
- TypeScript, lint, testes automatizados e `deno check` passaram. A migração foi exercitada em PostgreSQL local (PGlite): limites, repetição, estorno, permissões, isolamento e exclusão da conta.
- **Nada foi publicado.** Nenhuma chamada real ao Gemini foi feita. A função nasce desligada (`garden_analysis_settings.enabled = false`).
- **`db push`:** o servidor já tem a `20261228230000` do PR #42, que não está nesta branch. O push precisa das duas presentes.
- Próximo passo: testar 5 a 10 fotos, publicar com autorização, construir as telas e atualizar a política de privacidade antes de ligar.

## Sessão de 29/12/2026 — Preparação da 1.6.0

- 1.5.6 integrada em `develop` pelo PR #44. Branch `feat/plant-health-1.6.0`, criada de `develop` em `ca01a80`. Manifestos em 1.6.0, `versionCode` 13.
- Só preparação: comparativo de provedores e decisões em aberto nas [notas](releases/1.6.0.md). Próximo passo: fotos de teste e escolha do provedor com o usuário.

## Sessão de 29/12/2026 — Adicionar plantas da 1.5.6

- 1.5.5 integrada em `develop` pelo PR #43. Branch `feat/add-plants-1.5.6`, criada de `develop` em `c2c3bfa`. Manifestos em 1.5.6, `versionCode` 12.
- `ScanPlantCard` abre Adicionar plantas. `launchPhotoOnOpen` pede à tela de identificação que inicie a câmera ou a galeria ao abrir, sem usar a URL.
- PR #44 para `develop`. Recompensas sem itens: `redeemed` continua no formato salvo, sempre vazio. Câmera e galeria pendentes de teste no Android ([notas](releases/1.5.6.md)).

## Sessão de 29/12/2026 — Conquistas da 1.5.5

- **Jardins:** `GardenSheet` (aberto por `openGardenSheet`) cria, edita e exclui; `GardenManagementDialog` virou `PlantManagementDialog`, só para plantas. Campos opcionais novos no jardim: `iconCover`, `tone`, `remindersMuted` e `defaultLightSpot`. `expo-image-manipulator` exige nova compilação Android. O npm 11 local retira entradas `peer` do `package-lock.json`; confira o diff antes de commitar.
- Branch `fix/interface-1.5.5`, criada de `develop` em `2385209`. Manifestos em 1.5.5, `versionCode` 11. Conquistas ganharam cartão e painel em Meu espaço, com resgate de pontos salvo na carteira local ([notas](releases/1.5.5.md)).
- TypeScript, lint e 160 testes passaram. Fluxo conferido no Chromium. Android físico pendente. O PR #42 altera `store.ts`: ao integrar as duas branches, exportar também `claimAchievement` por `callStore`.
- Avatar abre `ProfileSheet` (Perfil e configurações), controlado por `openProfileSheet` em `shellUiStore` e montado uma vez no layout raiz, para sobreviver à navegação do retorno do Google. Preferências saíram de Meu espaço.
- Conta no mesmo painel, por decisão do usuário em 29/12: `useAccountFlow.ts` tem a lógica, `AccountForms.tsx` as telas e `/account` só abre o painel sobre Meu espaço.
- **Aviso de conta não encontrada:** migração `20261229180000_add_account_exists.sql` e Edge Function `account-exists` aplicadas em produção em 29/12. Limites: 10 consultas por hora por IP e 300 por dia no total. A função SQL só aceita `service_role`. O usuário escolheu o aviso sabendo que ele revela se um e-mail tem conta.
- **`db push`:** a migração `20261228230000` do PR #42 está no servidor e não em `develop`. Até a integração, o push desta branch precisa das duas migrações presentes.
- **Agenda:** `CareAgendaSheet` montado no layout raiz e aberto por `openAgendaSheet({ gardenId, week, day })`. Rota `/agenda` e aba do jardim removidas. `useGardenAccess` ficou sem uso na interface e foi mantido para o Plus.
- **Conflito esperado com o PR #42:** ele altera o antigo `account.tsx`. Ao integrar, levar para `useAccountFlow`/`AccountForms` o `GardenSyncPanel`, `deleteGardenWorkspace` na exclusão, `action=delete` e os textos de sincronização, e rever "continuam neste aparelho" no painel. A conferência do usuário na recuperação já foi trazida.
- Próximo passo: novos ajustes de interface pedidos pelo usuário e, ao encerrar, PR para `develop`.

## Sessão de 28/12/2026 — encerramento da revisão da 1.5.4

- Usuário aprovou o resultado e encerrou a revisão. [PR #41](https://github.com/NeytanBelisario/Gardenfy/pull/41), branch `feat/home-routine-1.5.4`, aguarda integração. O último commit de interface é `a316b30`, com os checks do GitHub aprovados. Esta sessão altera apenas documentação.
- Prioridades apresentadas para discussão: validar a base no Android, implementar backup/restauração do acervo com teste entre aparelhos, concluir os fluxos de conta e preparar o teste fechado na Play. Saúde por foto continua planejada para 1.6. Lançamento público e cobrança do Plus continuam na 2.0. Nenhuma etapa posterior foi iniciada.

## Sessão de 28/12/2026 — refinamento visual da 1.5.4

- [PR #41](https://github.com/NeytanBelisario/Gardenfy/pull/41), branch `feat/home-routine-1.5.4`. Agenda com intervalo abreviado e atalho da semana junto à data selecionada. Menu de ações por foto no álbum. Resumo mostra os álbuns com registros e oferece um ponto de entrada para a primeira foto de uma planta.
- Chromium verificou o intervalo na virada do ano, o atalho da semana, a escolha de planta, o cancelamento do primeiro registro, as ações de edição e exclusão e a comparação. Capturas anotadas geradas fora do repositório com dados de exemplo. Preview em `http://localhost:8082`.

## Sessão de 28/12/2026 — agenda, resumo e álbum da 1.5.4

- Escopo complementado no [PR #41](https://github.com/NeytanBelisario/Gardenfy/pull/41), branch `feat/home-routine-1.5.4`. A agenda informa as regas previstas e preserva o período e a seleção ao voltar da planta. O resumo mostra atividade semanal, prioridades de rega e luz e cobertura acumulada do álbum. A evolução usa uma grade e compara a primeira e a última foto ou duas fotos escolhidas.
- TypeScript, lint e 157 testes passaram. Chromium validou a volta da planta para a data escolhida, a volta à semana inteira, os indicadores do resumo, a comparação por atalho e seleção manual, e a abertura dos diálogos de edição e exclusão. Resumo e comparação conferidos em três larguras. Android físico pendente. Preview em `http://localhost:8082`.

## Sessão de 28/12/2026 — home da 1.5.4

- PR #40 integrado em `develop` no commit `631bc49`. A branch `feat/home-routine-1.5.4` parte dessa base. O commit `a19f965` contém o ajuste da home e os manifestos em 1.5.4, com Android `versionCode` 10.
- O Para hoje abre a agenda geral. Com as regas em dia, mostra o total de cuidados registrados e a próxima rega com atalho para a data correspondente. A rega rápida, os bônus e as capas dos jardins foram preservados.
- TypeScript, lint e 157 testes passaram. Chromium a 320, 390 e 768 px verificou as pendências, a transição após registrar as regas e a abertura da agenda semanal e da próxima data. Android físico pendente. Preview em `http://localhost:8082`.

## Sessão de 22/12/2026 — fechamento visual da 1.5.3

- Jardim e planta compartilham um lápis contornado com fundo circular e área de toque de 44 px. Chromium confirmou a abertura e o cancelamento dos dois diálogos de edição. TypeScript, lint e 157 testes passaram.
- Ajustes visuais encerrados a pedido do usuário. Branch `feat/care-agenda-1.5.3`, [PR #40](https://github.com/NeytanBelisario/Gardenfy/pull/40) para `develop`. A integração, os testes em Android físico e a validação do Plus com conta real estão pendentes. Preview em `http://localhost:8082`.

## Sessão de 21/12/2026 — agenda da 1.5.3

- PR #39 integrado em `develop` no commit `ce168fa`. A branch `feat/care-agenda-1.5.3` parte dessa base. O commit `eabf22d` reúne o redesign e a versão 1.5.3 com Android `versionCode` 9.
- Agenda com semana de segunda a domingo, filtro por data, atalho Hoje, explicação sob demanda e cartões para cuidados registrados, previstos e atrasados. O componente atende o jardim e a agenda geral.
- TypeScript, lint e 157 testes passaram. Chromium em 320, 390 e 768 px validou a navegação entre períodos, seleção de dia, acesso Plus de visitante, registro e persistência de rega, e agenda geral. Android físico e acesso Plus com conta real seguem pendentes. Preview em `http://localhost:8082`.

## Sessão de 21/12/2026 — detalhes da planta redesenhados

- Ajuste visual no [PR #39](https://github.com/NeytanBelisario/Gardenfy/pull/39), branch `feat/plant-evolution-1.5.2`. Cabeçalho simples, abas sublinhadas, cartão de rega com acesso direto à frequência, luz e adubação em linhas e histórico recolhível.
- Chromium verificou a página a 320, 390 e 768 px, abertura dos diálogos de frequência e luz, aba Evolução, registro de rega e adubação e histórico após recarregar. Preview em `http://localhost:8082`.
- Após a revisão, o botão de edição da planta ganhou um lápis preenchido de 26 px em verde escuro, alinhado à primeira linha do nome, com área de toque de 44 px. A abertura e o cancelamento da edição passaram no Chromium.

## Sessão de 21/12/2026 — indicadores de rega e luz

- Os cartões do jardim receberam indicadores de próxima rega e adequação da luz no [PR #39](https://github.com/NeytanBelisario/Gardenfy/pull/39), branch `feat/plant-evolution-1.5.2`. Usam o calendário de rega, o local informado e a referência da espécie. O cartão identifica quando a referência usada é uma estimativa da IA.
- Chromium validou os estados de primeira rega, rega em dois dias, atraso, local por definir, luz adequada e luz a rever. Layout conferido a 320, 390 e 768 px, com abertura dos detalhes e do cadastro. Preview em `http://localhost:8082`.

## Sessão de 21/12/2026 — lista de plantas compacta

- Ajuste visual no [PR #39](https://github.com/NeytanBelisario/Gardenfy/pull/39), branch `feat/plant-evolution-1.5.2`. Abas do jardim com sublinhado, botão Adicionar na linha do título e contador ao lado de Plantas do jardim. Os cartões mostram foto, nome e situação dos cuidados. Rega e luz ficam nos detalhes da planta. O cadastro reúne catálogo e identificação por foto.
- TypeScript, lint e 156 testes passaram. No Chromium, foram verificadas três larguras (320, 390 e 768 px), abas, abertura dos detalhes e entrada nos fluxos de catálogo e identificação. Preview em `http://localhost:8082`.

## Sessão de 21/12/2026 — navegação da 1.5.2 simplificada

- Ajuste no [PR #39](https://github.com/NeytanBelisario/Gardenfy/pull/39), na branch `feat/plant-evolution-1.5.2`. O jardim ganhou as abas Plantas, Agenda e Resumo. A planta ganhou Cuidados e Evolução, com álbum e estatísticas na mesma página. A agenda geral continua em Meu espaço e os links antigos redirecionam para a seção correspondente.
- Chromium com dados isolados confirmou troca de abas na mesma página, retorno do álbum ao resumo, rota antiga do resumo, cadastro e comparação de fotos e rega pela agenda. Preview em `http://localhost:8082`.

## Sessão de 21/12/2026 — álbum e agenda da 1.5.2

- O PR #38 foi integrado em `develop` no commit `219546e`. A branch `feat/plant-evolution-1.5.2` parte dessa base. A implementação está em `5b749f0`.
- Disponíveis no preview: álbum local com comparação manual, agenda por dia e semana, visão mensal condicionada a Plus e resumo de cuidados de planta e jardim. Manifestos em 1.5.2, Android `versionCode` 8.
- TypeScript, lint, 156 testes e exportações Android e web passaram. No Chromium com dados isolados, foram conferidos galeria, persistência após recarregar, comparação, edição, exclusão, rega na agenda, bloqueio mensal para visitante e resumos por planta e jardim. A migração SQL foi executada em PostgreSQL local com papéis simulados para validar isolamento entre contas, expiração e acesso somente leitura.
- A migração de acesso ainda precisa ser aplicada em ambiente de teste para validar Plus com conta real. Android físico está pendente. As fotos continuam locais. A escolha do provedor e das regras de uso da IA segue aberta. [PR #39](https://github.com/NeytanBelisario/Gardenfy/pull/39) em rascunho para `develop` e preview em `http://localhost:8082`.

## Sessão de 20/12/2026 — evolução e análise do jardim em discussão

- **Direção do usuário:** evolução por fotos, análises, previsões e estatísticas; agenda gratuita útil e Premium mais completa. Botão Análise completa na página do jardim para Plus ou créditos em avaliação. Análise individual na página da planta. Inclusão em Recompensas adiada.
- **Limite da base:** o fluxo atual mantém foto atual e histórico de cuidados/identificações, mas pode limpar fotos substituídas. Álbum com fotos próprias datadas precisa ser desenvolvido antes da comparação longitudinal. Fotografias anteriores já removidas exigem novo envio do usuário.
- **Proposta:** resumo real de agenda/cuidados separado das observações e estimativas da IA; comparação das fotos por período, prioridades justificadas e plano de acompanhamento revisável. Análise de jardim mostra cobertura, seleção de plantas e custo antes de iniciar. Cotas, preços, acesso Plus e versão definitiva aguardam definição.
- **Checks:** leitura dos modelos/armazenamento e revisão documental com `git diff --check`. Implementação aguarda definição do escopo.

## Sessão de 20/12/2026 — proposta de recompensas e assinatura

- **Pedido:** usuário propôs para a 1.5.2 mudar o foco das recompensas para análises da planta com IA e benefícios exclusivos da assinatura, solicitando mais sugestões.
- **Registro:** ideia adicionada ao plano oficial e ao HTML. Catálogo, preço em pontos, cotas e escopo de implementação aguardam definição. Sugestão apresentada de acesso básico gratuito, créditos obtidos com pontos e benefícios recorrentes Plus.
- **Dependências:** sincronização e validação do saldo no servidor da 1.4/1.5, serviço de Saúde da 1.6 e cobrança da 2.0. Conta, saldo local e assinatura exigem validação de acesso no servidor para proteger os recursos pagos.
- **Checks:** revisão documental e `git diff --check`. Próximo passo é definir benefícios e regras da 1.5.2 com o usuário antes da implementação.

## Sessão de 20/12/2026 — fechamento visual da 1.5.1

- **Aceite:** usuário aprovou o resultado e pediu encerramento da versão visual. Etapa da 1.5.1 concluída e documentada, com integração do PR #38 pendente.
- **Branch / backup:** `feat/profile-progress-1.5.0`; implementação `32a57b9`, validações `eec6ebd`. Base de retorno `29550d5` disponível em `origin/chore/backup-ui-before-redesign-1.5.1`.
- **Checks da implementação:** TypeScript, lint, 148 testes, exportações Android/web e roteiro Chromium com persistência em três larguras aprovados na sessão anterior. Fechamento altera documentação, validada com `git diff --check`.
- **Pendências reais:** sincronização/migração de jardins, plantas, cuidados e fotos da 1.4; validação de pontos/resgates no servidor da 1.5; etapas de Auth ainda pendentes nas notas 1.4/1.4.1; testes Android completos previstos para a 1.6. PRs #37 e #38 continuam em rascunho por essas pendências.
- **Continuidade:** aguardar pedido da próxima etapa. Antes de uma feature dependente em nova branch, integrar a base e atualizar `develop`. A 1.6 Saúde continua planejada, com provedor e orçamento a definir. Lançamento público segue na 2.0.

## Sessão de 20/12/2026 — prancha visual implementada com retorno preparado

- **Branch / PR:** `feat/profile-progress-1.5.0`, PR #38. Redesenho publicado no commit `32a57b9`, mantendo a preparação da 1.5.1.
- **Retorno preparado:** versão anterior no commit `29550d5`, publicada também em `origin/chore/backup-ui-before-redesign-1.5.1`. Para retornar à interface anterior em uma nova etapa, executar `git revert 32a57b9`, validar, atualizar este registro e publicar. Preserva o histórico e os dados locais compatíveis. Confirmar mudanças posteriores antes de reverter.
- **Feito:** início sem jardim unificado com imagem editorial local de aproximadamente 90 KB e criação/identificação; início com acervo prioriza rotina e cards fotográficos; jardim com cabeçalho compacto, edição e ações; cards preservam rega, timer e luz; perfil com hierarquia revista; menu simplificado, barra Jardins/Identificar/Espaço e recompensas com prévias. Dados da interface vêm do armazenamento existente.
- **Checks:** `npm run check` (TypeScript, lint e 148 testes), `git diff --check`, exportações Expo Android/web com 15 rotas estáticas. Chromium em 320/390/768, inspecionando capturas. Criar jardim, adicionar planta pelo catálogo, editar/cancelar jardim, registrar rega, resgatar item e recuperar rega/resgate após recarregar passaram com dados isolados de teste. Nenhum erro JavaScript ou overflow horizontal nessas telas. As imagens remotas das plantas foram interceptadas no teste visual para evitar depender do catálogo externo.
- **Limites:** Android físico, permissões, leitor de tela e fonte ampliada nativa pendentes. Exportação Android gera o bundle, sem compilar ou instalar APK. Fotos, saldo e nomes de teste ficaram no contexto isolado do navegador, sem conta real.
- **Backup e próximo passo:** `32a57b9` e a branch de retorno confirmados no remoto. Expo Web ativo em `http://localhost:8082`. Usuário revisa o visual antes de avançar. Sincronização da 1.4 e integração dos pontos ao servidor seguem pendentes.

## Sessão de 20/12/2026 — foto restaurada no cabeçalho

- **Branch / PR:** `feat/profile-progress-1.5.0`, PR #38, preparação da 1.5.1.
- **Correção solicitada:** cabeçalho de Meu espaço volta a mostrar a foto da conta. Acesso à conta concentrado no botão Meu perfil do menu lateral, que abre `/account`. Perfil mantém o conteúdo compacto.
- **Checks:** TypeScript, lint e testes automatizados. Navegação no Chromium com visitante. Android pendente.

## Sessão de 20/12/2026 — perfil compacto

- **Branch / PR:** continuidade da 1.5.1 em `feat/profile-progress-1.5.0`, PR #38.
- **Feito:** a pedido do usuário, bloco de identidade e título duplicado substituídos pelo cabeçalho Meu espaço e lápis para gerenciar a conta. Visitantes têm atalho de entrada no mesmo lugar. Card de progresso no início da página. Foto Google e moldura adquirida disponíveis no menu lateral.
- **Validação:** TypeScript, lint e testes automatizados; Chromium com conta simulada e visitante, lápis/entrada abrindo `/account`, larguras 320/390/768 e revisão visual. Android pendente.
- **Próximo passo:** revisar perfil compacto no preview. Sugestões adicionais de navegação e apresentação aguardam escolha do usuário.

## Sessão de 20/12/2026 — Meu espaço, preparação da 1.5.1

- **Branch / PR:** continuidade autorizada de `feat/profile-progress-1.5.0`, PR #38 aberto. Manifestos e lockfile em 1.5.1, Android `versionCode` 7.
- **Feito:** perfil inspirado na referência, identidade da conta e foto, card de sequência/pontos, três contagens, conquistas e histórico dos últimos 20 cuidados expansíveis, lembretes, privacidade e suporte. Foto procura metadados e identidade Google, aceitando `picture` quando `avatar_url` estiver vazio ou inválido.
- **Checks:** `npm run check` com 148 testes, TypeScript e lint. Chromium em 320/390/768 com navegação e estados vazios. Foto e saída em sessão simulada e rede interceptada. Sem CSP ou erro JS no navegador limpo. Inspeção HTTP sem cabeçalho CSP. Aviso fornecido corresponde à CSP de extensão do Chrome, sem causa demonstrada para a foto real.
- **Foto real:** usuário confirmou que apareceu após recarregar o preview.
- **Pendências:** Android e revisão visual do perfil. Sem build. Integração ao servidor da 1.4/1.5 segue pendente.
- **Próximo passo:** revisar `http://localhost:8082/profile` e PR #38. Detalhes em `releases/1.5.1.md`.

## Sessão de 20/12/2026 — foto da conta e menu da 1.5.0

- **Branch / PR:** continuidade de `feat/profile-progress-1.5.0` (PR #38), conforme pedido de ajustes da versão em andamento. `develop` conferido e atualizado antes do trabalho.
- **Feito:** avatar do cabeçalho e do menu com foto da conta Google e fallback. Menu pela esquerda com fechamento, rolagem, cuidados, sequência e pontos reais, acesso à conta, perfil/conquistas, notificações, privacidade e navegação existente. Sair encerra a sessão local, com feedback em falha.
- **Checks:** `npm run check` (TypeScript, lint e 146 testes) e `git diff --check`. Chromium em 390 × 844 e 320 × 568 com inspeção de capturas, abertura/fechamento e navegação para recompensas e notificações. Foto e saída verificadas com sessão Google simulada e rede interceptada, sem operações em contas reais.
- **Pendências:** revisão visual pelo usuário com sua conta Google e validação Android. Menu usa cuidados, sequência e pontos locais. Integração ao servidor continua pendente conforme notas da 1.5.0.
- **Próximo passo:** testar no Expo Web em `http://localhost:8082` e revisar o PR #38.

## Sessão de 10/12/2026 — pontos no app

- **Branch / PR:** `feat/profile-progress-1.5.0` (PR #38).
- **Feito:** regas elegíveis e bônus em Para hoje, saldo no Perfil e tela de Recompensas. As trocas aplicam as personalizações e são gravadas junto do saldo no armazenamento local dos jardins.
- **Validação web:** Chromium com viewport de 390 × 844. Rega, bônus, saldo no Perfil, resgate e persistência após recarregar passaram.
- **Pendências:** revisão visual pelo usuário e integração com a conta após sincronizar o histórico de cuidados.

## Sessão de 10/12/2026 — mockup de pontos

- **Branch / PR:** revisão do mockup da 1.5.0 em `feat/profile-progress-1.5.0` (PR #38).
- **Feito:** saldo único, rega de 2 pontos, bônus de 5 pontos e indicação dos pontos que faltam para cada troca.
- **Checks:** fluxo de rega, bônus, troca e reinício validado com DOM simulado, incluindo tentativas duplicadas. Servidor local entregou o HTML atualizado.
- **Próximo passo:** revisar a experiência do mockup antes de definir a economia que será integrada ao app.

## Sessão de 08/12/2026 — 1.4 integrada na branch da 1.5

- **Branch / PR:** `feat/account-sync-1.4.0` (PR #37) integrada por merge em `feat/profile-progress-1.5.0` (PR #38), a pedido do usuário. A 1.5.0 segue com as contas incluídas; versão dos manifestos em 1.4.1, `versionCode` 6, vinda da 1.4.
- **Conflitos:** `profile.tsx` mantém o estado completo dos jardins (card de progresso) e a sessão da conta (botão "Entrar ou criar conta"); plano, HTML e este arquivo mantêm os registros das duas branches. Acentos quebrados de um parágrafo da 1.4.0 no HTML corrigidos.
- **Checks:** `npm install` (lockfile da 1.4 com `expo-crypto`), `npm run check` (TypeScript, lint e 144 testes) e `git diff --check`. Expo web iniciado para revisão visual. O `.env` local aponta para o Supabase de produção: cadastro na web cria contas reais.
- **Próximo passo:** continuar a 1.5.0 sobre esta base. Pendências da 1.4 seguem: sincronização e migração do acervo, testes em Supabase de teste e configuração do Google OAuth.

## Sessão de 07/12/2026 — início da 1.5.0

- **Branch:** `feat/profile-progress-1.5.0`, criada de `develop` (`2335036`). O usuário decidiu pular a 1.4.2.
- **Feito:** o Perfil mostra cuidados registrados, sequência atual e melhor sequência, e marcos calculados a partir dos jardins do aparelho.
- **Checks:** `npm run check` e `git diff --check`. Validação visual em dispositivo pendente.
- **Economia e interface:** proposta de valores e catálogo inicial nas [notas da 1.5.0](releases/1.5.0.md), com [mockup interativo](mockup-recompensas.html). O JavaScript do mockup foi verificado com DOM simulado para rega, nível, saldo, compra e reinício.
- **Próximo passo:** base de contas e sincronização de cuidados antes de lançar XP, Sementes e recompensas confirmadas no servidor. O PR #37 segue em rascunho.

## Sessão de 07/12/2026 — versão da branch e pendências

- **Branch / PR:** `feat/account-sync-1.4.0`, [PR #37 em rascunho](https://github.com/NeytanBelisario/Gardenfy/pull/37). Configuração em 1.4.1, `versionCode` 6.
- **Pendências:** [1.4.0](releases/1.4.0.md) cobre validação de contas e sincronização; [1.4.1](releases/1.4.1.md) cobre configuração OAuth e validação do Google. A Caixa de ideias registra sugestões para um ajuste futuro.
- **Checks:** consistência da versão nos manifestos e `git diff --check`. Testes de ponta a ponta seguem pendentes e o build ainda precisa ser gerado.

## Sessão de 07/12/2026 — integração com Google para a 1.4.1

- **Branch / PR:** `feat/account-sync-1.4.0`, [PR #37 em rascunho](https://github.com/NeytanBelisario/Gardenfy/pull/37). Mantida a base de contas em revisão para desenvolver o fluxo que depende dela.
- **Feito:** opção de entrada com Google, OAuth PKCE pelo Supabase, retorno ao app instalado e ao web. O Android precisa de um build com `expo-crypto`. Contas que só têm identidade Google podem confirmar a exclusão digitando `EXCLUIR`.
- **Checks:** TypeScript, lint e `git diff --check`. Testes de ponta a ponta continuam pendentes.
- **Próximo passo:** habilitar o cliente Google no Supabase Auth e cadastrar os redirects descritos em `DEVELOPMENT.md`, depois validar a jornada. A 1.4.0 segue com testes integrados e sincronização do acervo pendentes.

## Sessão de 07/12/2026 — validação da primeira etapa da 1.4.0

- **PR #37:** CI aprovado em `69cddb4`. `npm run check` local também aprovado (TypeScript, lint e 144 testes).
- **Exclusão da conta:** migração executada em PostgreSQL local via PGlite com tabela de usuários e identidade simuladas. Anônimo, sessão sem identidade e exclusão de outra conta foram rejeitados. A exclusão da própria conta funcionou e repetir a operação preservou a outra conta.
- **Fechamento pendente:** ainda falta testar cadastro, confirmação e recuperação por e-mail em Supabase configurado e implementar e validar a migração e a sincronização do acervo. O PR segue em rascunho. O login com Google ficou previsto para a 1.4.1, depois do fechamento da 1.4.0.

## Sessão de 07/12/2026 — primeira etapa da 1.4.0

- **Branch:** `feat/account-sync-1.4.0`, a partir de `develop` (`2335036`, PR #36 do Sentry integrado). Código publicado em `c2ab95a`; [PR #37 em rascunho](https://github.com/NeytanBelisario/Gardenfy/pull/37).
- **Feito:** tela de conta no Perfil, cadastro por nome de usuário, e-mail e senha, entrada por e-mail, recuperação por código, sessão persistente, saída e exclusão da própria conta. O nome de usuário é de exibição. A migração de exclusão está no repositório. Jardins seguem armazenados no aparelho e o uso sem conta continua disponível.
- **Checks:** `npm run check` com Node 22.22.2 e npm 10.9.7, incluindo TypeScript, lint e 144 testes. Export Expo Android/web com URL e chave fictícias e rota `/account`. Nenhuma chamada de Auth real, migração aplicada, execução em aparelho ou teste no painel do Sentry.
- **Próximo passo:** configurar o provedor de e-mail e a recuperação por código em um Supabase de teste, aplicar a migração nesse ambiente e validar a jornada. Continuar a 1.4.0 com migração do acervo local, isolamento por conta e sincronização de dados e fotos.

## Sessão de 16/11/2026 — relatório de falhas 1.3.4

- **Base:** PR #35 (1.3.3) já integrado em `develop` (`2c99623`); branch `fix/sentry-1.3.4` a partir dele.
- **Feito:** `@sentry/react-native` ~7.11.0 com plugin (`my-company-xr2`/`react-native`) e `getSentryExpoConfig` no Metro; `src/features/monitoring` (`initMonitoring`, `reportError`, `withMonitoring`, filtros de rastros com testes); política e tela "Seus dados" atualizadas. Configuração manual: o `@sentry/wizard` exige login interativo. Detalhes em [releases/1.3.4.md](releases/1.3.4.md).
- **Versão:** 1.3.4, Android `versionCode` 5. Dependência nativa, sem OTA. Sem build.
- **Checks:** `npm run check` (142 testes), `expo install --check` e `expo export` Android/web com DSN. Não executado: build EAS, erro de teste no painel e celular.
- **EAS:** `EXPO_PUBLIC_SENTRY_DSN` e `SENTRY_AUTH_TOKEN` (secret, escopo `org:ci`, validado com `sentry-cli info`) cadastrados no ambiente `production`.
- **Pendências do usuário:** "Prevent Storing of IP Addresses" no Sentry; revisão da política.
- **Próximo passo:** PR `fix/sentry-1.3.4` → `develop`; depois, build da 1.3.4 e um erro de teste para confirmar a chegada no painel.

## Sessão de 13/11/2026 — tela do jardim 1.3.3

- **Base:** PR #34 (1.3.2) integrado em `develop` (`94e8d5a`) com autorização do usuário; branch `fix/garden-screen-1.3.3` a partir dele.
- **Feito:** topo com degradê, atalhos "Adicionar planta" e "Identificar por foto", "Plantas do jardim" com contador, cards com próxima rega, timer compacto, botão de rega e chip de luz, lista por urgência de rega. Timer e textos de rega compartilhados com a página da planta. Detalhes em [releases/1.3.3.md](releases/1.3.3.md).
- **Versão:** 1.3.3, Android `versionCode` 4. Sem build ou OTA.
- **Checks:** `npm run check` aprovado (typecheck, lint sem avisos, 138 testes). Visual aprovado pelo usuário no Expo web. Não executado: Android e TalkBack.
- **Pendências do usuário (de 1.3.1):** conta no Sentry e revisão da política de privacidade.
- **Próximo passo:** 1.3.4, a partir de `develop` atualizado, só com pedido explícito do usuário.

## Sessão de 13/11/2026 — página da planta 1.3.2

- **Branch:** `fix/plant-details-1.3.2`, a partir de `develop` (`cbb62d2`, PR #31). Uma primeira versão (`c39cf54`) foi revertida (`eb4e7fc`) e refeita nesta sessão com o usuário revisando cada iteração no web local (localhost:8083). PR #32 (documentação do APK 1.3.1) segue independente.
- **Feito:** topo com degradê e botões redondos; foto ao lado do nome com lápis de edição e selo de situação; card de próxima rega com timer de dias em segmentos e datas relativas; Luz com status por adequação e local em frase; Adubar com última data; histórico recolhível em linha do tempo com Rotina. Detalhes em [releases/1.3.2.md](releases/1.3.2.md). Sem novas dependências ou migrações.
- **Versão:** app/package/lockfile 1.3.2, Android `versionCode` 3. Runtime `appVersion`: OTA desta versão não alcança o APK 1.3.1.
- **Checks:** `npm run check` aprovado (typecheck, lint sem avisos, 137 testes). Visual aprovado pelo usuário no Expo web. Não executado: Android, TalkBack e degradê nativo.
- **Próximo passo:** PR `fix/plant-details-1.3.2` → `develop`. Em seguida, 1.3.3 (tela do jardim), a partir de `develop` atualizado.

## Sessão de 10/11/2026 — deploy da 1.2.0 e 1.3.1 (privacidade e estabilidade)

- **Deploy da 1.2.0:** chave `GEMINI_API_KEY` cadastrada pelo painel do Supabase. A primeira tentativa, pela CLI no PowerShell, gravou um valor diferente da chave e a função respondia `configuration`; o diagnóstico veio da comparação do SHA-256 mostrado por `supabase secrets list`. Projeto vinculado à CLI (`supabase link`), migração `care_estimates` aplicada e `estimate-care` publicada. Testada com chamadas reais: espécie conhecida (HTTP 200), mesma espécie vinda do cache (1 s) e espécie inventada (`known: false`).
- **Base:** PR #30 (1.3.0) integrado em `develop` (`203b167`); branch `release/1.3.1` a partir dele. Versão 1.3.1, `versionCode` 2.
- **Feito:** rascunho da [política de privacidade](PRIVACY.md); aviso antes da primeira foto (`src/features/privacy`); tela "Seus dados" (`src/app/privacy.tsx`, link no Perfil); remoção de metadados da foto em `identify-plant` (`stripImageMetadata`); `ErrorBoundary` no layout com `AppErrorScreen` e `reportError`.
- **Checks:** `npm run check` (130 testes) e `deno check` do `identify-plant`. A nova versão do `identify-plant` foi publicada e testada com uma foto PNG com GPS (HTTP 200, Monstera deliciosa). Não executado: telas no navegador ou celular.
- **Pendências do usuário:**
  - revisar a política (responsável e contato já preenchidos);
  - conta no Sentry.
- **Próximo passo:** perguntar sobre o PR `release/1.3.1` → `develop`. O usuário pretende validar e ajustar a 1.3 antes da 1.4.

## Sessão de 10/11/2026 — 1.3.0 (interface e base de produto)

- **Base:** PR #29 (1.2.0) integrado em `develop` (`519cdd5`). O merge foi feito antes de o CI aparecer no PR (falha no comando de espera); o CI do push em `develop` rodou depois e passou em todos os passos, inclusive `deno check` de `estimate-care` e o export Android/web. Daqui em diante, esperar os checks existirem antes do merge.
- **Branch:** `release/1.3.0`, versão 1.3.0. Usuário escolheu manter a identidade visual atual.
- **Feito:** tokens (`src/theme/tokens.ts`) aplicados em 26 arquivos com os mesmos valores; `Button` e `Card` em `src/components/ui`; checklist "Primeiros passos" (`src/features/onboarding`) na home; alvos de 48 dp; `useAccessibilityPrefs` (toast de Desfazer 3× mais longo com leitor de tela, sem animação com "reduzir movimento"); `usePopOnTrue` no botão de rega e no Para hoje. Guia em [DESIGN.md](DESIGN.md).
- **Checks:** `npm run check` (128 testes). Não executado: visual no navegador/celular e TalkBack.
- **Pendências do usuário:** monitoramento e política de privacidade (1.3.1); secret `GEMINI_API_KEY` para o deploy da 1.2.0 (o usuário vai cadastrar e avisar; então rodar `db push` e `functions deploy estimate-care`).
- **Próximo passo:** perguntar sobre o PR `release/1.3.0` → `develop`. A 1.4.0 (conta e sincronização) depende de OAuth Google, assinatura Android e decisão dos métodos de login.

## Sessão de 10/11/2026 — 1.2.0 (estimativa de cuidados por IA)

- **Base:** PR #28 (1.1.1) integrado em `develop` (`04c9e4f`) por instrução do usuário; branch `release/1.2.0` a partir dele. Versão 1.2.0, `versionCode` 2.
- **Servidor:** função `estimate-care` (`supabase/functions/estimate-care/`), núcleo puro em `core.ts` (validação do pedido, prompt, `responseSchema`, parser estrito, mapeamento de erros, linhas de cache). `consumeQuota` ganhou `scope`, `perClientLimit` e `dailyBudget { key, limit }`; `identify-plant` mantém as mesmas chaves e limites. Migração `20261110120000_add_care_estimates.sql` (tabela fechada por RLS, só service role). CI roda `deno check` das duas funções; ambos passaram localmente com Deno 2.9.6.
- **App:** `careEstimate.ts` (tipo, validador, `getCareReference` com prioridade ficha → IA), `careEstimateService.ts` (cliente e espécies pendentes), `CareEstimateSync` no layout (fila única, para na sessão com `configuration`, retoma ao voltar ao app após rede/limite), `applyCareEstimate` no store, campo `careEstimate` na planta. Selo "Estimativa da IA" nas barras, resumo no painel ⓘ e aviso enquanto busca.
- **Fichas:** 30 espécies (26 novas), URLs da NC State conferidas com HTTP 200.
- **Checks:** `npm run check` (126 testes) e `deno check` das funções. Não executado: chamada real ao Gemini, telas no navegador/celular.
- **Pendente do usuário:** chave Gemini como secret `GEMINI_API_KEY` e ok para `db push` e deploy de `estimate-care`.
- **Próximo passo:** perguntar sobre o PR `release/1.2.0` → `develop`. A 1.3.0 depende da direção visual do usuário.

## Sessão de 10/11/2026 — 1.1.1 e testes adiados até a 1.6

- **Decisão do usuário:** seguir o [plano oficial](PLANO_OFICIAL.md) versão a versão sem APK nem testes no celular até a 1.6, que valida tudo desde a 1.1.0. Ao fim de cada versão, perguntar antes de abrir o PR para `develop`.
- **Integração:** PR #26 (`release/1.1.0`) e PR #27 (plano oficial) integrados em `develop` por instrução do usuário; o #27 precisou de merge de `develop` (conflito só no `ROADMAP.md`, resolvido mantendo as duas seções).
- **Branch:** `release/1.1.1`, a partir de `develop` (`34c38dc`). Versão 1.1.1; `versionCode` continua 2 (nenhum APK distribuído desde a 1.0.0).
- **Feito:** modo compacto da tela da planta (`src/hooks/useCompactLayout.ts`, `CareMeter` com ação em ícone) e troca de `shadow*`/prop `pointerEvents` por `boxShadow`/estilo. Notas em [releases/1.1.1.md](releases/1.1.1.md).
- **Checks:** `npm run check` (typecheck, lint, 112 testes). Não executado: layout em 320/360/390 px e sombras no Android.
- **Adubação:** usuário decidiu manter a frase "Última adubação"; frequência própria fica como ideia para depois da 1.2.
- **Próximo passo:** PR `release/1.1.1` → `develop` (autorizado, com merge); depois, 1.2.0 (código da estimativa de cuidados; deploy depende da chave Gemini do usuário).

## Sessão de 05/11/2026 — início da 1.1.0

- **Fechamento da 1.0.0:** issue #20 comentada com o APK validado (`26e1260`, build `ac0491f2`) e fechada; [PR #24](https://github.com/NeytanBelisario/Gardenfy/pull/24) integrado em `develop` (`55085c6`).
- **Sincronização:** [PR #25](https://github.com/NeytanBelisario/Gardenfy/pull/25) `main` → `develop` com a licença MIT e a seção "Licença" do README (`f3f752f`), checks verdes, integrado por instrução do usuário (`c8ddcf1`) e trazido para esta branch. `develop` contém toda a `main`.
- **Branch:** `release/1.1.0`, criada de `develop` (`55085c6`) por escolha do usuário: as mudanças da 1.1.0 serão definidas ao longo do trabalho e ficam nesta mesma branch, em commits por etapa, com PR para `develop`.
- **Versão:** `version` 1.1.0 (`app.json`, `package.json` e raiz do lockfile) e `android.versionCode` 2. Como `runtimeVersion` segue `appVersion`, updates OTA publicados a partir desta branch ou da `develop` após a integração atingem apenas APKs 1.1.0; hotfix para quem tem a 1.0.0 deve partir da tag `v1.0.0`/`main`.
- **Checks:** `npx expo config` com versão 1.1.0/código 2 e `git diff --check`. Sem mudança de código; app não executado.
- **Ajustes aprovados (um bloco por vez, commit após aprovação do usuário na web local):** ficha "Conheça sua planta" no painel ⓘ (`24cf9c9`), revisar espécie dentro do ⓘ (`617a1ef`), barra de Água com frequência por planta (`7a200a7`) e barra de Luz pelo local da planta (`9a37ae3`).
- **Pendência registrada pelo usuário — celulares estreitos:** a tela de detalhes ainda não foi conferida em larguras pequenas. Análise do código: em 320 px lógicos sobram ~212 px dentro de cada barra (padding da tela 20 + card 20 + barra 14), e ícone 40 + botão "Ajustar/Mudar" ~70 deixam ~80 px para o estado (fonte 17), que quebra em 3–4 linhas; em 360 px, ~120 px. Os botões "Registrar rega/adubação" (mínimo 140 cada) empilham abaixo de ~330 px, e o título de 32 px com o ⓘ quebra com nomes longos. Caminho proposto: breakpoint por `useWindowDimensions` (< 360/380), reduzir paddings aninhados, trocar o botão de texto da barra por ícone ou levá-lo para a linha de detalhe, e reduzir título/estado no modo compacto. Validar em 320/360/390 no navegador e no celular.
- **Blocos seguintes aprovados:** barra de Rotina (`9db0931`), mini-barra e contagem de sede na lista do jardim (`8d37762`), rega em um toque com Desfazer e seção Para hoje (`ae3c615`, inclui correção de botão aninhado no web), Sequência e home sem contadores (`e874e33`), lembretes locais com `expo-notifications` ~55.0.27 (`06c61ff`, instalado com npm 10.9.7; lockfile só com o pacote e duas dependências).
- **Checks:** `npm run check` (TypeScript, lint, 112 testes), `npx expo install --check` e `expo export --platform android` aprovados. Telas conferidas pelo usuário no navegador; notificações não testadas (web não suporta).
- **Avisos conhecidos no console web:** `shadow*` e `props.pointerEvents` obsoletos, anteriores à 1.1.0 (AppHeader, AppNavbar, `_layout`, `gardens/new`, toast); mensagens de `contentscript.js` vêm de extensão do navegador.
- **Pendências para a 1.1.1:** layout em telas estreitas (análise acima), limpeza dos avisos de estilo do web e o que surgir na validação do APK. Remover a frase de adubação ou dar frequência própria à adubação ainda não foi discutido.
- **Próximo passo:** revisar o PR `release/1.1.0` → `develop`, gerar o APK de produção pelo EAS e validar no celular: lembretes (permissão Android 13+, horário, reinício do aparelho), Para hoje, rega com Desfazer e barras. Depois, PR `develop` → `main`, tag e release `v1.1.0` somente com instrução.

## Sessão de 02/11/2026 — lançamento da 1.0.0

- **Validação:** usuário instalou o APK final (`26e1260`, build EAS `ac0491f2`) e percorreu a jornada no celular sem problemas encontrados. OTA e notas integrados em `develop` pelo PR #22 (`cc50ff1`).
- **Promoção:** [PR #23](https://github.com/NeytanBelisario/Gardenfy/pull/23) `develop` → `main`, checks verdes, integrado por instrução do usuário em `f09aff5`. Fora de `docs/` e README, o código é idêntico a `26e1260`.
- **Release:** [v1.0.0](https://github.com/NeytanBelisario/Gardenfy/releases/tag/v1.0.0), tag anotada em `f09aff5`, marcada como Latest. Anexos `Gardenfy-1.0.0-android.apk` (95.322.981 bytes, digest GitHub igual ao SHA-256 local `0c94d6aa…3190`) e `.sha256`; downloads públicos com HTTP 200.
- **Ferramentas:** GitHub CLI 2.103.3 instalado via winget e autenticado como `yDiony` (escrita, sem administração).
- **Pendências:** comentar a validação e fechar a issue #20 (ação bloqueada pelo controle de permissões nesta sessão). Esta atualização de documentação segue em `docs/release-1.0.0-published` para `develop`; a `main` recebe na próxima promoção.
- **Próximo passo:** hotfixes de JavaScript por `eas update --channel production` ([DEVELOPMENT.md](DEVELOPMENT.md#hotfix-sem-novo-apk-eas-update)); Fase 1.1 conforme roadmap, com diferenciação da aba Foto (identificar sem exigir jardim) como candidata.

## Sessão de 02/11/2026 — APK final da 1.0.0

- **Estado:** PR #21 integrado em `develop` (`6689a68`) só até `81f3ace` (logo). Os commits de OTA e documentação (`045d64f`, `26e1260`, `d484a5f`) e as notas desta sessão continuam em `feat/brand-logo`, aguardando novo PR para `develop`.
- **Build:** [EAS `ac0491f2`](https://expo.dev/accounts/ydiony/projects/Gardenfy/builds/ac0491f2-339f-440c-b3c4-13c60c999187) concluído com o código `26e1260`. APK com 95.322.981 bytes, SHA-256 `0c94d6aa78f096f0da63eb27299036ffa1343cd9d805f4cab8c1cc6fbc193190`; cópia local em `%LOCALAPPDATA%/Gardenfy/builds/Gardenfy-1.0.0-android.apk`. Link do artefato EAS expira em cerca de 30 dias.
- **Inspeção do APK:** logo nos ícones/splash; `expo-updates` com `assets/app.manifest`, URL `u.expo.dev`, canal `production` e runtime `1.0.0`. Comparado ao APK `adc09f2`, +4,76 MB: cerca de 4 MB do `expo-updates` (dex, metadados e libs nativas) e 0,7 MB de imagens; bundle JS igual. Não houve instalação no celular nesta sessão.
- **Documentação:** [releases/1.0.0.md](releases/1.0.0.md) com tamanho, SHA-256, build, logo, OTA e aviso da consulta de updates.
- **Próximo passo:** abrir PR `feat/brand-logo` → `develop`, atualizar o link do APK na issue #20 e validar no celular. Depois, PR `develop` → `main` e release `v1.0.0` com APK e `.sha256`, somente com instrução específica.

## Sessão de 31/10/2026 — logo antes da 1.0.0 estável

- **Base/branch:** `feat/brand-logo`, criada de `develop` atualizado (`8cfe61a`, após #19). Issue #20 (validação do APK 1.0.0) segue aberta, sem itens marcados.
- **Achado:** o APK 1.0.0 do EAS (`adc09f2`) ainda usa os ícones do template Expo (ícone azul, foreground/monocromático/favicon e splash padrão).
- **Entrega:** logo original em `assets/brand`, símbolo recortado com transparência e ícones iOS/Android adaptativo/monocromático, splash e favicon gerados a partir dele. Fundo do ícone adaptativo e da splash em `#FDF9F3`. Símbolo no menu lateral e logo no README. Detalhes em [assets/brand/README.md](../assets/brand/README.md).
- **Checks:** `npm run check` (typecheck, lint, 93 testes), `npx expo config` com cores novas, `git diff --check`. App conferido via Expo web local; nenhum APK gerado nem teste Android desta branch.
- **OTA:** `expo-updates` ~55.0.33 adicionado, `runtimeVersion` com política `appVersion`, `updates.url` do projeto EAS e canal `production` no perfil de build. Fluxo de hotfix em [DEVELOPMENT.md](DEVELOPMENT.md#hotfix-sem-novo-apk-eas-update). Build EAS `06be1658` (sem OTA) cancelado para que o APK oficial já saia com updates. `npm run check`, `expo install --check` e `npm ci --dry-run` aprovados; `expo-doctor` aponta só problemas anteriores (`newArchEnabled` no schema e `@expo/config-plugins` direto).
- **Build em andamento ao encerrar:** [EAS `ac0491f2`](https://expo.dev/accounts/ydiony/projects/Gardenfy/builds/ac0491f2-339f-440c-b3c4-13c60c999187), perfil `production`, código `26e1260`, canal `production`; resultado ainda não conferido. Consultar com `npx eas-cli@latest build:view ac0491f2-339f-440c-b3c4-13c60c999187`.
- **Pendências:** abrir PR para `develop` (`gh` indisponível nesta máquina). Conferir o build de produção EAS com logo e OTA, atualizar tamanho/SHA-256 em [releases/1.0.0.md](releases/1.0.0.md) e o link do APK na issue #20, e refazer a validação. Imagens antigas do template (`expo-*`, `react-logo*`, `logo-glow`, `tutorial-web`, `tabIcons`) não são referenciadas e podem ser removidas numa limpeza separada.
- **Próximo passo:** revisar os ícones no PR e integrar; seguir com o build e a validação da 1.0.0.

## Sessão de 28/10/2026 — ajustes da beta e preparação da 1.0.0-beta.2

- **Base/branch:** `release/1.0.0-beta.2`, criada de `origin/develop` (`2fd5625`), código idêntico ao APK da beta.1 mais documentação. Usuário informou ter concluído os passos da issue #15; registrar aparelho, versão Android e evidências na issue.
- **Entrega:** aviso de planta adicionada (`SuccessToastHost`/`successToastStore`), exclusão de jardim/planta movida para os diálogos de edição, aba Criar removida da barra inferior, texto do card sem cuidados. Expo 55.0.32. Remoção do endpoint Gemini `analyze-plant`, da tela/parser legados e do perfil fixo; utilitários do servidor em `supabase/functions/_shared/core.ts`. `versionCode` Android 2. Notas em [releases/1.0.0-beta.2.md](releases/1.0.0-beta.2.md).
- **Checks:** `npm run check` (typecheck, lint, 93 testes), `npx expo install --check`, `deno check` de `identify-plant` e `git diff --check`. Aviso e exclusões conferidos pelo usuário no navegador (Expo web); nenhum APK gerado nem teste Android desta branch.
- **Ambiente:** lockfile atualizado com npm 10 (o do Node 22 do `.nvmrc`); npm 11/Node 24 desta máquina remove entradas de peers opcionais do lockfile. Stash local na `main` com essa diferença de `package-lock.json`, sem valor a preservar.
- **Pendências:** decidir pacote Android definitivo e assinatura de produção (trocar qualquer um impede atualizar sobre a beta.1); remover função `analyze-plant` e secrets Gemini no painel Supabase; validar no Android; gerar APK/tag/release da beta.2 quando solicitado. Alerta alto restante de `zod` via `@expo/cli` exige troca de versão principal do Expo.
- **Próximo passo:** publicar a branch e abrir PR para `develop`; depois, Fase 1.1 proposta: ampliar catálogo/fichas de cuidados, lembretes de rega e backup/exportação local.

## Sessão de 04/10/2026 — publicação da beta e apresentação no GitHub

- **Base/branch/PR:** PR #14 já integrado pelo usuário; `develop` atualizado com `git pull --ff-only origin develop` em `2d99498`. Nova tarefa em `docs/mvp-beta-release`, [PR #16](https://github.com/NeytanBelisario/Gardenfy/pull/16) aberto para `develop`, com labels `documentation`/`release`; nenhum merge realizado nesta sessão.
- **Release:** [1.0.0-beta.1](https://github.com/NeytanBelisario/Gardenfy/releases/tag/v1.0.0-beta.1) publicada por solicitação do usuário, como pre-release. Tag anotada no código `1a9190e`; as mudanças entre esse código e a integração são somente documentação.
- **APK:** `Gardenfy-1.0.0-beta.1-android.apk`, 90.564.805 bytes, e `.sha256` anexados. Hash local e digest GitHub iguais: `b3f36fdd87f95031f3c3db6d822d81b2100d93f9476be5a99c423fabef3ab7ff`. É o APK autônomo já instalado/validado na sessão anterior, com assinatura de avaliação/debug; não houve novo build ou novo teste no celular nesta tarefa.
- **Commits/README:** `4910882` apresentação simples, download e três capturas reais; `3f6bbaf` notas da beta, distribuição e guias atualizados. Ambos publicados no remoto; fechamento com registro de CI/PR e link de distribuição também publicado na mesma branch. Apenas barras do sistema recortadas e redução de tamanho; nomes de teste e imagem pública de Monstera, sem fotos da galeria/configurações.
- **GitHub:** release `app` preservada e identificada como histórica, com link para a beta. Label `release`, [milestone 1](https://github.com/NeytanBelisario/Gardenfy/milestone/1) e [issue #15](https://github.com/NeytanBelisario/Gardenfy/issues/15) criados para acompanhar câmera, TalkBack e assinatura de produção.
- **Limitação de acesso:** credencial com escrita/triagem, sem administração/manutenção. Alteração de descrição/tópicos retornou 404 e não foi aplicada. Texto, tópicos e passos para o administrador prontos em [GITHUB_RELEASE.md](GITHUB_RELEASE.md).
- **Documentação:** notas da beta, forma de distribuir e guias atualizados para a preparação já integrada. A versão estável continua pendente; este trabalho não promove `develop` para `main`.
- **Verificações desta tarefa:** tag/commit, tamanho e SHA-256 do APK, estado `uploaded` de ambos os anexos e publicação `draft=false`/`prerelease=true` conferidos. Downloads públicos e três imagens com HTTP 200; checksum público igual ao local. Capturas finais inspecionadas e `git diff --check` aprovado; links locais sem destinos ausentes. [CI da documentação](https://github.com/NeytanBelisario/Gardenfy/actions/runs/37237571661) aprovado em `3f6bbaf`; consultar checks do PR após o push de encerramento. Não houve execução local de testes do app nesta tarefa de documentação.
- **Próximo passo:** integrar a documentação em `develop` após revisão e concluir os aceites da issue #15. A página inicial continua mostrando o README de `main` até a promoção; administrador pode atualizar About desde já. Densidade do celular ainda precisa da restauração registrada na sessão anterior quando o aparelho reconectar.

## Sessão de 04/10/2026 — Supabase e validação no celular

- **Branch/PR:** `feat/release-v1`, [PR #14](https://github.com/NeytanBelisario/Gardenfy/pull/14) para `develop`, ainda não integrado. `develop` permanece em `80d0750`; nenhum merge, tag ou release realizado.
- **Etapas publicadas:** `7a13ad7` formulários/contraste; `6c92623` MIME real da imagem Android; `d7a00e9` ações acessíveis/navegação; `0c01c1d` decoder e dependências; `0e5b1d8` teclado; `9071c47` revisão preservada e rolagem; `4b8acb7` área dos botões Android em todas as telas; `96fb031` navegação da foto fora do redimensionamento do teclado; `1a9190e` rótulos ampliados e texto de confirmação. São 19 commits de preparação até o código final, com backup em `origin/feat/release-v1`; documentação desta validação publicada na etapa de encerramento.
- **Supabase:** chave Pl@ntNet configurada pelo usuário e reconhecimento real validado no servidor e no celular. Não é necessário novo token. Cota compartilhada continua 450/dia UTC e 10/origem/hora; tentativas canceladas também podem consumir quota.
- **Dispositivo:** Samsung SM-G781B, Android 13. APK autônomo instalado como atualização preservou os dois jardins e duas plantas anteriores. Foto pública de Monstera usada por escolha do usuário; nenhuma foto pessoal enviada. Cadastro, cuidados, reidentificação, edição, exclusão de planta/jardim, ausência de rede, cancelamentos e persistência após limpar cache foram exercitados. Jardim desta sessão removido após cancelar/confirmar exclusão; reinício manteve os dois jardins/duas plantas anteriores. Evidências e limites em [TESTING.md](TESTING.md).
- **Interface:** revisão visual em 320/390/768 lógicos no mesmo celular, fonte 1,4, teclado, menu, espaço local e AR Em breve. Corrigidos formato da foto, contraste, rótulos, scroll, rascunho e navegação. Fonte/rede/permissão restauradas; falta apenas restaurar a densidade após reconectar o celular, conforme registro abaixo.
- **Checks:** 112 testes, TypeScript, lint sem avisos, compatibilidade Expo, Deno e exports aprovados. [CI com instalação limpa do código final](https://github.com/NeytanBelisario/Gardenfy/actions/runs/37185848291) verde em `1a9190e`; checks da documentação final no PR. `npm ci` Windows encontrou lock de arquivo nativo; `npm install` recuperou o ambiente e checks passaram.
- **APK final:** `%LOCALAPPDATA%/Gardenfy/builds/Gardenfy-1.0-evaluation-1a9190e.apk`, 90.564.805 bytes; SHA-256 `B3F36FDD87F95031F3C3DB6D822D81B2100D93F9476BE5A99C423FABEF3AB7FF`. Build e assinatura v2 verificados, instalado no celular. Fonte 1,4 manteve rótulos em uma linha; abrir/fechar teclado na revisão manteve navegação ancorada e oculta durante digitação.
- **Conexão ao encerrar:** aparelho desconectou após o último teste, antes de restaurar densidade 443 para o valor original 540. Fonte já voltou a 1,0; rede, câmera e serviços de acessibilidade anteriores foram conferidos/restaurados. Ao reconectar, executar `adb -s RXCTA0B0TPZ shell wm density 540` e reabrir Gardenfy. Última revisão é rascunho não salvo; nenhum cadastro extra feito nos jardins anteriores. Foto pública de Monstera permanece na galeria para facilitar novos testes; imagem sintética do logo foi removida.
- **Dependências:** correções compatíveis aplicadas sem alterar versões principais de Expo/RN. Restam 23 alertas altos derivados de duas dependências de ferramentas sem patch disponível (`braces`/`node-forge`), ausentes nos bundles inspecionados. Triagem e monitoramento documentados em TESTING.md; auditoria não está zerada.
- **Pendências reais:** captura nova de planta pela câmera e jornada com TalkBack não comprovadas; assinatura/canal de distribuição de produção ainda não definidos. APK usa assinatura de avaliação. Não houve teste nativo iOS/tablet/gestos. Não declarar cobertura de 100% nem versão publicada.
- **Próximo passo:** revisar o PR e os critérios de [RELEASE_1.0.md](RELEASE_1.0.md), concluir aceite específico de câmera/acessibilidade e definir distribuição. Integração e promoção `develop` → `main` exigem instrução específica.

Os registros abaixo preservam o histórico anterior a esta validação.

## Sessão de 04/10/2026 — preparação da versão 1.0

- **Branch:** `feat/release-v1`, criada de `develop` atualizado em `80d0750`; árvore limpa na abertura.
- **Escopo autorizado:** manutenção de jardins/plantas, experiência fluida, identificação Pl@ntNet e fichas locais de cuidados. AR em breve, sem execução nativa. Ver `RELEASE_1.0.md`.
- **Entrega:** AR substituído por Em breve e Viro removido; navegação Jardins/Criar/Foto/Espaço; cadastro abre detalhes, cuidados e últimas datas têm destaque, busca encontra nomes com/sem acentos, imagens têm fallback. Identificação compartilhada usa Pl@ntNet com revisão explícita da espécie e fichas locais de quatro espécies, com fontes. Sem percentuais novos de saúde/água/luz da foto.
- **Persistência:** schema v4 com espécie e histórico de identificação; v1/v2/v3 continuam migrando sem descartar cuidados/análises. Nome pessoal, descrição e cuidados são preservados na reidentificação. Retry de gravação não repete o provedor.
- **Etapas publicadas:** `dcb2893` escopo/docs; `b2e6334` domínio/fichas; `9dc731d` backend; `9acbd68` AR/navegação; `cf79e17` revisão da foto; `9dc2bcd` cuidados/UX; `7233a18` textos/permissões/crédito; `030edc3` cota compartilhada/CI/regressões. Todos em `origin/feat/release-v1`.
- **Documentação:** `6fbe0dc` publicou setup Pl@ntNet, persistência v4, roteiro de aceite e continuidade. Resultados finais e triagem de dependências registrados na etapa de encerramento.
- **PR:** [#14 — preparar Gardenfy 1.0](https://github.com/NeytanBelisario/Gardenfy/pull/14), rascunho com base em `develop`; não integrado. [CI remoto](https://github.com/NeytanBelisario/Gardenfy/actions/runs/37180890829) aprovado no commit `6fbe0dc`; consultar checks do PR após a atualização final.
- **Checks:** `npm run check` aprovado (TypeScript, lint sem avisos, 109 testes); Deno 2.9.6 com imports congelados e compatibilidade Expo aprovados. Exports finais Android/web aprovados, com 12 rotas estáticas. Links locais e `git diff --check` aprovados. CI inclui Deno e export web.
- **Dependências:** `npm audit --omit=dev` reportou 42 entradas (29 altas, 12 moderadas, 1 baixa, nenhuma crítica), incluindo ferramentas Expo/Metro. Triagem preliminar do sourcemap e prioridade concreta para `decode-uri-component` em [TESTING.md](TESTING.md). Não houve upgrade forçado/incompatível; correções e avaliação de exposição permanecem como critério de distribuição.
- **Supabase:** função `identify-plant` implantada via CLI autenticada e migração `20261004120000` aplicada; lint remoto do banco sem erros. RPC continua restrita a `service_role`, permite limite até 500; app usa 10/origem/hora + 450 compartilhadas/dia UTC. Saúde remota: sem chave pública → 401; com chave pública → 500/configuration, pois ainda falta `PLANTNET_API_KEY`. Nenhuma identificação real bem-sucedida foi registrada.
- **Android:** prebuild novo sem Viro e `assembleRelease` aprovados (JDK 17/SDK 36, 571 tarefas, 28m44s). APK em `android/app/build/outputs/apk/release/app-release.apk` (90.554.333 bytes), com bundle embarcado, quatro ABIs e assinatura v2 verificada. Pacote `com.anonymous.Gardenfy`, versão 1.0.0/code 1, mínimo API 24/target 36. Manifesto sem permissão de microfone e arquivo sem entradas Viro. Mesmo keystore de avaliação anterior; atualização ainda não instalada/testada.
- **Arquivos locais preservados:** nativo anterior em `%LOCALAPPDATA%/Gardenfy/native-backups/android-before-release-v1-20261004-022912`; cópia do APK em `%LOCALAPPDATA%/Gardenfy/builds/Gardenfy-1.0-evaluation-6fbe0dc.apk`, com hash igual ao original. Pastas nativas e APK não estão no Git. ADB sem dispositivo e navegador de automação indisponível, portanto nenhuma interação/inspeção visual nova ocorreu. Preview temporário da tarefa na porta 8083 encerrado.
- **Pendências reais:** configurar chave Pl@ntNet conforme [ANALYSIS.md](ANALYSIS.md#configurar-plantnet), identificação real e roteiro Android da 1.0, instalar/testar APK sem Metro como atualização, preparar assinatura de distribuição e concluir triagem/correções de dependências. Não há declaração de lançamento nem autorização de merge.
- **Próximo passo:** usuário configurar a chave no painel, conectar Android e executar o roteiro vigente com o APK; seguir pela triagem de dependências. Revisar/integrar PR somente com instrução. A promoção `develop` → `main` aguarda os critérios de [RELEASE_1.0.md](RELEASE_1.0.md).

## Sessão de 01/10/2026 — documentação inicial

- **Branch:** `docs/mvp-development-guide`, criada a partir de `develop`.
- **PR:** [#2 — documentação do MVP e desenvolvimento](https://github.com/NeytanBelisario/Gardenfy/pull/2), integrado em `develop` nesta sessão por autorização do usuário.
- **Backup remoto:** commits das etapas publicados em `origin/docs/mvp-development-guide`; a atualização deste handoff também deve ser publicada ao encerrar.
- **Base:** `develop` criada a partir de `origin/main` e publicada no remoto.
- **Entrega:** regras para agentes, guia de ambiente/troca de PC, roadmap proposto, README, exemplo de ambiente, versão inicial de Node e template de PR.
- **Validação:** revisão dos scripts, rotas e stores existentes; `git diff --check` e verificação dos links locais. Nenhuma instalação, compilação, lint ou execução em dispositivo realizada; esta tarefa altera documentação e arquivos de apoio.
- **Estado do produto:** nenhuma feature do aplicativo foi implementada nesta sessão. O roadmap aguarda os detalhes adicionais do usuário.
- **Próximo passo:** revisar o escopo proposto com os próximos detalhes; depois do merge deste PR, atualizar `develop` e criar uma nova branch para a tarefa escolhida.

## Sessão de 01/10/2026 — M0: ambiente reproduzível

- **Branch:** `chore/reproducible-development`, criada a partir de `develop` atualizado após integrar o PR #2.
- **PR:** [#3 — ambiente reproduzível e CI](https://github.com/NeytanBelisario/Gardenfy/pull/3), integrado pelo usuário em `develop` em 02/10/2026.
- **Backup remoto:** commits por etapas publicados em `origin/chore/reproducible-development`; este registro também será publicado.
- **CI remoto:** workflow disparado pelo PR; consultar o resultado dos checks no GitHub. O sucesso local não substitui essa execução.
- **Entrega:** ESLint Expo flat config, scripts `typecheck`/`check`, versão de Node/npm, extensão ESLint recomendada, workflow de checks, guia Android e roteiro manual.
- **Dependências:** patches compatíveis com Expo 55/React Native 0.83, mantendo React 19.2.0. `@expo/log-box` foi declarado diretamente para resolver conflito de peer do Expo Router; o override de React usa versão explícita para contornar erro de resolução `$react` no npm. Lockfile preservado e atualizado.
- **Checks locais aprovados:** `npm ci --no-audit --no-fund`, `npm run check` (types/lint sem avisos), `npx expo install --check`, export Android, prebuild Android sem instalação e `git diff --check`. Após a atualização de `shell-quote`, o lockfile também passou em `npm ci --dry-run`.
- **Segurança:** atualização de `shell-quote` eliminou o alerta crítico identificado. `npm audit` ainda reporta 23 alertas (1 baixo, 16 moderados e 6 altos) em dependências. A correção automática falhou por erro do endpoint de auditoria; triagem/correções restantes devem ser feitas antes da distribuição, sem forçar upgrades incompatíveis.
- **Limites:** não há JDK, Android SDK/adb ou dispositivo nesta máquina. Nenhum APK foi compilado/instalado e câmera/AR/jornada não foram testados em dispositivo. O prebuild avisou sobre Nova Arquitetura, mas `android/gradle.properties` gerado contém `newArchEnabled=true`.
- **Infraestrutura:** CLIs Supabase/Vercel e conectores não disponíveis nesta sessão. Nenhum serviço externo foi criado; persistência local continua sendo a proposta inicial.
- **Próximo passo:** revisar e integrar o PR M0; criar branch a partir de `develop` atualizado para persistência de jardins/plantas e fotos duráveis. Usar armazenamento local versionado, hidratação inicial e testes de falha/recuperação; não sobrescrever dados válidos quando leitura falhar.

## Sessão de 02/10/2026 — M1: persistência local

- **Branch:** `feat/persistent-gardens`, criada a partir de `develop` atualizado após o merge do PR #3 (`a91f8df`).
- **PR:** [#4 — persistência local](https://github.com/NeytanBelisario/Gardenfy/pull/4), integrado pelo usuário em `develop` em 02/10/2026 (`343d44e`).
- **CI remoto:** workflow disparado pelo PR, incluindo os 24 testes; consultar o resultado no GitHub.
- **Entrega:** AsyncStorage com schema v1 validado, hidratação inicial com retry, fila de gravação e memória atualizada somente após confirmação. Criação, inclusão pelo catálogo e resultados de análise/reanálise persistem.
- **Fotos:** cópia nativa para o diretório de documentos do app, referências relativas resolvidas no sandbox atual e limpeza em falhas/reanálise. Implementação web converte object URLs em data URI; não houve validação do app web nesta sessão.
- **Interface:** estados de carregamento/salvamento, feedback de falhas e bloqueio de toques repetidos. Navegação e resultado salvo aguardam gravação. O catálogo não inicializa mais o store por efeito colateral; nome de jardim é obrigatório.
- **Commits por etapas:** armazenamento/fotos/testes; integração às telas; documentação e continuidade. Publicados em `origin/feat/persistent-gardens`.
- **Checks locais aprovados:** instalação limpa com `npm ci --no-audit --no-fund`, `npm run check` (typecheck, lint e 24 testes), `npx expo install --check`, export Android, prebuild Android sem instalação, instalação dry-run após alinhar `@types/node` ao Node 22, links locais e `git diff --check`.
- **Cobertura:** novo store recupera dados salvos; falhas de leitura/escrita/cópia preservam estado anterior; operações simultâneas são serializadas; fotos sobrevivem à remoção do cache e à realocação de diretório em teste com arquivos reais. Os adapters nativos são separados do domínio e não foram executados em dispositivo.
- **Limites:** JDK/adb/dispositivo não disponíveis; nenhum APK foi compilado ou instalado, nenhuma câmera/AR ou chamada real ao Gemini foi testada. Novas dependências nativas exigem reconstruir o app para teste no aparelho.
- **Estado de M1:** persistência, hidratação e fotos implementadas/testadas no domínio. Edição/exclusão e representação de métricas desconhecidas continuam pendentes. Não há conta, sincronização nem backend nesta entrega.
- **Próximo passo:** revisar/integrar o PR da persistência, testar o roteiro no aparelho e criar nova branch a partir de `develop` atualizado para edição/exclusão de jardins e plantas. A etapa de cuidados/histórico vem depois.

## Sessão de 02/10/2026 — M1: edição e exclusão

- **Branch:** `feat/edit-delete-gardens-plants`, criada de `develop` atualizado após integrar o PR #4 (`343d44e`).
- **PR:** [#5 — edição e exclusão de jardins e plantas](https://github.com/NeytanBelisario/Gardenfy/pull/5), integrado pelo usuário em `develop` em 02/10/2026 (`892475f`).
- **Etapas publicadas:** `3a151bc` (operações persistentes e regressões), `fdc3b00` (formulários e confirmações). `828ff25` (validação de ordem da exclusão e documentação).
- **Entrega:** edição de nome/ambiente/ícone do jardim e nome/descrição da planta; exclusão com confirmação e aviso de remoção em conjunto no jardim; retorno à home após excluir jardim. Dados/análises/fotos preservados nas edições; nomes obrigatórios; feedback de falha e bloqueio durante gravação.
- **Persistência:** mesma fila/schema v1, sem dependências novas. Exclusão grava antes de limpar fotos sem uso, preserva referências compartilhadas e recalcula agregados/contagens. Falha de gravação não muda memória/fotos; falha de limpeza pode deixar órfãos. IDs excluídos não são recriados por operações atrasadas.
- **Checks:** `npm run check` (TypeScript, lint sem avisos e 35 testes), export Android e `git diff --check` aprovados. Roteiro manual atualizado em `TESTING.md`.
- **Limites:** sem JDK/adb/SDK/dispositivo; não houve compilação de APK nem execução da interface no aparelho. Cancelamento, teclado, acessibilidade, navegação e adapters nativos precisam de validação manual. Métricas desconhecidas continuam pendentes; esta etapa não altera sua representação.
- **Backup:** commits das etapas publicados em `origin/feat/edit-delete-gardens-plants`; atualização final do handoff também publicada ao encerrar.
- **Próximo passo:** revisar/integrar este PR e executar roteiro no aparelho. Após integração, atualizar `develop` e criar nova branch para diferenciar métricas desconhecidas de zero, última entrega funcional pendente de M1. Cuidados/histórico seguem depois.

## Sessão de 02/10/2026 — M1: métricas desconhecidas

- **Branch:** `fix/unknown-plant-metrics`, criada de `develop` atualizado após integrar o PR #5 (`892475f`).
- **PR:** [#6 — métricas desconhecidas e médias com zero](https://github.com/NeytanBelisario/Gardenfy/pull/6), integrado pelo usuário em `develop` em 02/10/2026 (`c144c97`).
- **Etapas publicadas:** `29adb19` (domínio, migração e regressões), `692d74d` (interface e catálogo), `30d7991` (documentação e roteiro).
- **CI remoto:** workflow disparado pelo PR; consultar o resultado dos checks no GitHub.
- **Entrega:** desconhecido usa `null` nas métricas/agregados; vitalidade/crescimento da planta permanecem opcionais. Zero conhecido entra nas médias e aparece como zero; jardim sem valores conhecidos mostra “Sem análise”. Indicadores compactos mostram “—” com explicação e rótulos acessíveis. Home/detalhes/resultados identificam estimativas da IA; detalhes informam cobertura das análises. Catálogo estático renomeado de `mocks.ts` para `catalog.ts`.
- **Migração:** schema v2 valida e lê v1, remove zeros de placeholder das plantas sem vitalidade e recalcula agregados; preserva análises reais, fotos, datas e nomes. Migração em memória sem gravação na leitura; próxima operação bem-sucedida salva v2. Falha mantém o JSON original.
- **Checks:** `npm run check` (TypeScript, lint sem avisos e 40 testes), export Android e `git diff --check` aprovados.
- **Limites:** nenhuma compilação de APK, execução da interface/adapters no aparelho ou chamada real à IA. Roteiro de métricas, acessibilidade/texto ampliado e migração em instalação existente aguarda dispositivo; bundle Android não substitui esses testes.
- **Backup:** commits por etapas publicados em `origin/fix/unknown-plant-metrics`; este registro do PR também é publicado no encerramento.
- **Próximo passo:** revisar/integrar este PR e executar os roteiros de M1 no aparelho. Após integração, atualizar `develop` e criar branch para detalhes da planta, cuidados e histórico (M2), conforme escopo combinado.

## Sessão de 02/10/2026 — M2: planta, cuidados e histórico

- **Branch:** `feat/plant-care-history`, criada de `develop` atualizado após integrar o PR #6 (`c144c97`).
- **PR:** [#7 — detalhes da planta, cuidados e histórico](https://github.com/NeytanBelisario/Gardenfy/pull/7), integrado pelo usuário em `develop` em 02/10/2026 (`3b660ff`).
- **CI remoto:** workflow disparado pelo PR; consultar o resultado dos checks no GitHub.
- **Etapas publicadas:** `04e71ba` (domínio, schema v3 e 13 regressões), `1483722` (detalhes, navegação e diálogos de cuidado), `7450156` (documentação e roteiro).
- **Entrega:** detalhes da planta com cards de hidratação/luz, origem/data e ausência de análise; ações Regar/Adubar; histórico cronológico misto, incluindo retratos das análises; correção de tipo/data/hora e exclusão confirmada de cuidados. Carregamento é tratado pelo bootstrap existente; alvo ausente, foto indisponível, salvamento e falhas têm feedback. Toques repetidos são bloqueados enquanto salva.
- **Regras:** cuidados registram ações do usuário sem alterar estimativas, data da análise, fotos ou contagens. Reanálise adiciona retrato sem apagar cuidados/análises anteriores. Histórico mantém valores, não fotos antigas; a foto atual usa a mesma limpeza existente.
- **Migração:** schema v3 lê v1/v2 sem gravação; histórico vazio ou última análise conhecida com data e ID determinístico. Análises anteriores/cuidados não armazenados nos formatos antigos não são recuperáveis. Próxima gravação confirmada salva v3; falha preserva o original.
- **Checks:** `npm run check` (TypeScript, lint sem avisos e 53 testes), 53 testes com `TZ=America/Sao_Paulo`, export Android, links locais e `git diff --check` aprovados.
- **Limites:** nenhum APK, teste em dispositivo ou chamada real à IA. Roteiro M2 em `TESTING.md` aguarda aparelho, incluindo migração de instalação existente, teclado, acessibilidade, navegação e adapters nativos. M1 também mantém validações manuais pendentes.
- **Backup:** commits por etapas publicados em `origin/feat/plant-care-history`; este registro do PR também é publicado no encerramento.
- **Próximo passo:** revisar/integrar este PR e validar jornadas M1/M2 no aparelho. Após integração, atualizar `develop` para a etapa M3 de unificação do serviço/parser e tratamento de falhas de análise. Backend/chamada pelo servidor ainda requer definição de escopo e serviço.

## Sessão de 02/10/2026 — M3: análise compartilhada e falhas locais

- **Branch:** `fix/unified-plant-analysis`, criada de `develop` atualizado após integrar o PR #7 (`3b660ff`).
- **PR:** [#8 — análise compartilhada, revisão e falhas](https://github.com/NeytanBelisario/Gardenfy/pull/8), integrado em `develop` (`f864678`).
- **CI remoto:** workflow disparado pelo PR; consultar o resultado dos checks no GitHub.
- **Etapas publicadas:** `b69e0cc` (serviço/parser, seleção, erros e regressões), `7ff0506` (tela/hook compartilhados e revisão antes de salvar), `354f61d` (documentação e limites locais).
- **Entrega:** os três caminhos usam o mesmo fluxo; câmera/galeria com feedback e bloqueio de toques repetidos; erro de configuração, conexão, quota, indisponibilidade, timeout (30s), resposta inválida e cancelamento. Rascunho exige confirmação para incluir/reanalisar; nome escolhido é separado da identificação da IA. Divergência de identificação gera aviso para revisão. Scan geral é consulta sem persistência.
- **Regras:** respostas inválidas não viram métricas via clamp; zeros válidos são mantidos. Erros não expõem payload/URL/credenciais. Cancelar/sair da tela aborta a espera e ignora resposta atrasada; trocar alvo reinicia a tela. Falha de análise não escreve no store; falha de gravação conserva rascunho para retry sem outra chamada à IA. Schema permanece v3.
- **Modelo:** configurável por `EXPO_PUBLIC_GEMINI_MODEL`, padrão `gemini-3.5-flash-lite`, com seleção revisada na documentação oficial (links em `ANALYSIS.md`). Removida a cadeia de modelos antigos; uma chamada por tentativa. SDK existente mantido, sem dependências novas.
- **Checks:** `npm run check` (TypeScript, lint sem avisos e 87 testes), export Android, links locais e `git diff --check` aprovados. 34 novas regressões, usando transporte/seletor simulados.
- **Limites:** nenhuma chamada real à IA, câmera/galeria/UI em dispositivo ou APK. A revisão documental não comprova acesso/quota/qualidade do modelo na conta; adapters nativos e SDK em rede aguardam roteiro manual. Cancelamento no cliente não garante evitar processamento/cobrança no serviço.
- **Backup:** commits por etapas publicados em `origin/fix/unified-plant-analysis`; este registro do PR também é publicado no encerramento.
- **Próximo passo:** revisar/integrar este PR e validar análise/Jornadas M1/M2 no aparelho. M3 continua parcial: definir e implementar chamada no servidor com credencial protegida, controle de acesso e limites, antes de distribuir. Serviço/backend ainda não escolhido.

## Sessão de 02/10/2026 — configuração inicial do Supabase

- **Branch:** `chore/setup-supabase`, criada de `develop` atualizado após integrar o PR #8 (`f864678`).
- **PR:** [#9 — configurar Supabase CLI](https://github.com/NeytanBelisario/Gardenfy/pull/9), integrado em `develop` (`26cfc11`).
- **Etapa concluída:** CLI Supabase `2.119.0` fixada como dependência de desenvolvimento; projeto local inicializado em `supabase/config.toml`; autenticação salva validada pela listagem de projetos.
- **Projeto remoto:** `Gardenfy` (`ukqsiclooawiqmttdobu`, região `us-west-2`) localizado com a credencial existente.
- **Vínculo remoto:** o projeto foi retomado pelo usuário e `npx supabase link --project-ref ukqsiclooawiqmttdobu --yes` concluiu com sucesso. A listagem da CLI confirmou `ACTIVE_HEALTHY` e `linked: true`; a listagem remota de Edge Functions respondeu sem funções cadastradas.
- **Checks locais:** `npm run check` aprovou TypeScript, lint sem avisos e 87 testes; `git diff --check` também passou. O `npm install` reportou 25 alertas de dependências (1 baixo, 13 moderados e 11 altos), sem correção automática aplicada nesta tarefa.
- **Segurança:** nenhum token, senha de banco ou segredo foi adicionado ao repositório. Arquivos temporários e ambientes locais do Supabase continuam ignorados.
- **Próximo passo:** revisar/integrar o PR de configuração. Depois, criar uma branch a partir de `develop` atualizado para implementar a Edge Function da análise, segredo Gemini, autenticação e limites de uso.

## Sessão de 02/10/2026 — M3: análise pelo servidor

- **Branch:** `feat/server-plant-analysis`, criada de `develop` atualizado após integrar o PR #9 (`26cfc11`).
- **PR:** [#10 — proteger análise por foto no Supabase](https://github.com/NeytanBelisario/Gardenfy/pull/10), integrado por `yDiony` em `develop` em 02/10/2026, às 15h43 (America/Sao_Paulo), no commit `6d1b1f5`. Integração conferida no GitHub em 03/10/2026; check remoto aprovado.
- **Entrega:** cliente envia somente foto/mime para a Edge Function `analyze-plant`; chave Gemini saiu do bundle e o SDK cliente foi removido. A função valida chave publicável, método, formato/tamanho, aplica timeout e chama uma única vez o endpoint REST do modelo.
- **Controle de uso:** migração cria tabela com RLS e RPC `security invoker`, acessíveis apenas por `service_role`. Limite de 10 análises por hora por origem; somente hash SHA-256 com salt secreto é salvo, com limpeza após dois dias.
- **Remoto:** migração `20261002174522` aplicada; secrets `ANALYSIS_RATE_LIMIT_SALT` e `GEMINI_MODEL` configurados; função versão 2 ativa. Chamada sem chave publicável retorna 401 e chamada autenticada retorna erro seguro de configuração enquanto falta `GEMINI_API_KEY`.
- **Checks:** `npm run check` aprovou TypeScript, lint sem avisos e 92 testes. Migração dry-run/aplicação/listagem passaram; teste transacional da cota aceitou 10 e recusou a 11ª chamada; `anon` recebeu permissão negada na RPC; lint remoto sem erro. Advisor encontrou dois avisos preexistentes em `public.rls_auto_enable()`, fora do escopo desta entrega.
- **Limitações:** nenhuma chave Gemini disponível nesta máquina, chamada real ao modelo, app em dispositivo ou APK. URL/chave publicável do Supabase foram configuradas no `.env` local ignorado; outros ambientes precisam recriar esses valores. Limite por origem é uma proteção provisória enquanto não há autenticação de usuário.
- **Próximo passo:** cadastrar `GEMINI_API_KEY` diretamente nos secrets do projeto, executar chamada real com foto não sensível e validar o fluxo no aparelho. Depois revisar/integrar o PR desta branch.

## Sessão de 03/10/2026 — Android e diagnóstico da análise real

- **Branch:** `chore/android-analysis-validation`, criada de `develop` atualizado em `6d1b1f5`, após confirmar a integração do PR #10. Não havia PRs abertos na retomada.
- **PR:** [#11 — faturamento da análise e validação Android](https://github.com/NeytanBelisario/Gardenfy/pull/11), integrado em `develop` em 03/10/2026 (horário de São Paulo), commit `56749e2`.
- **Etapas publicadas:** `47520dc` (diagnósticos seguros do servidor), `0936ecf` (HTTP 402 tratado como configuração, com regressões) e `0c2268d` (build, jornada local e documentação).
- **Ambiente:** Windows, Node `22.22.2` e npm `10.9.7` portáteis em `%LOCALAPPDATA%\Gardenfy\tools`; arquivo oficial conferido por SHA-256. Dependências instaladas pelo lockfile; dry-run confirmado com as versões fixadas. `.env` público preenchido pelo usuário e ignorado pelo Git; CLI Supabase `2.119.0` autenticada e vinculada ao projeto existente.
- **Android:** JDK 17, Platform/Build Tools 36 e NDK `27.1.12297006`; aparelho Samsung `SM-G781B`, Android 13 / API 33, ARM64. `expo run:android --device SM_G781B --no-bundler` compilou o APK debug com Nova Arquitetura e instalou como atualização do aplicativo existente. Nenhuma desinstalação ou limpeza de dados executada.
- **Abertura:** Metro inicialmente ficou vinculado somente a `::1`; o app não alcançou o bundle pelo USB e mostrou diálogo de aplicativo sem resposta. Metro foi reiniciado com `--lan`, hostname `127.0.0.1`, e o encaminhamento `adb reverse` está ativo; `/status` respondeu 200 por IPv4. O app voltou a responder e a home abriu pela rota `gardenfy:///`, exibindo os dados anteriores. Nenhum reinício forçado do processo executado.
- **Jornada local:** criado jardim separado `Validacao 03-10`, adicionada Monstera pelo catálogo e registrados uma rega e uma adubação. Detalhes e histórico apresentaram os dois eventos, em ordem correta, com água/luz ainda desconhecidas. Após `Reload` no menu de desenvolvimento (reinicialização do JavaScript), jardim, planta e ambos os cuidados foram recuperados do armazenamento nativo. Não equivale a testar encerramento completo do processo, reinício do aparelho ou fotos duráveis.
- **Servidor:** usuário cadastrou `GEMINI_API_KEY`. Requisições com imagem pública do catálogo passaram pela autenticação e alcançaram o Gemini, que respondeu HTTP 402 para `gemini-3.5-flash-lite`. Logs agora registram apenas status/modelo e tipo da falha, sem foto, payload, resposta bruta ou credenciais. Função atualizada no Supabase; nova requisição retornou `500 / configuration`, comprovando a classificação corrigida.
- **Checks:** `npm run check` aprovado com TypeScript, lint sem avisos e 94 testes; compatibilidade Expo e export Android aprovados na preparação; build APK debug e instalação aprovados nesta etapa. `git diff --check` aprovado.
- **Pendências:** regularizar faturamento/créditos do projeto Gemini e repetir a análise; validar encerramento/reabertura completos, fotos duráveis, edição/exclusão, câmera/galeria, acessibilidade e AR no aparelho. Não há análise bem-sucedida nem roteiro nativo completo validado nesta sessão. O jardim de teste permanece no aparelho para revisão.
- **Backup:** código e documentação publicados em `origin/chore/android-analysis-validation`; este registro do PR também será publicado no encerramento. Não fazer merge sem instrução específica.
- **Próximo passo:** regularizar o projeto da chave Gemini e repetir uma chamada real com imagem não sensível; depois validar o fluxo no aparelho e os cenários manuais restantes. Metro permanece ativo por USB neste PC.

## Sessão de 03/10/2026 — continuidade sem Gemini

- **Branch:** `docs/local-work-continuation`, criada de `develop` atualizado em `56749e2`, após confirmar o merge do PR #11.
- **PR:** [#12 — continuidade pelo catálogo e cuidados sem Gemini](https://github.com/NeytanBelisario/Gardenfy/pull/12), integrado em `develop`, commit `1f1919d`.
- **Decisão do usuário:** continuar sem Gemini. Usar catálogo e cuidados locais; análise por foto e faturamento ficam adiados, com M3 ainda parcial. Nenhuma nova chamada ao provedor ou alteração de secrets/configuração realizada nesta retomada.
- **Entrega:** README e guia explicam o uso local; roteiro prioriza edição/exclusão, correção de cuidados, encerramento/reabertura e uso sem rede. As telas de análise continuam disponíveis, sem bloqueio novo no código.
- **Checks:** `npm run check` aprovado na base integrada: TypeScript, lint sem avisos e 94 testes. Os 13 links locais, a âncora do roteiro e `git diff --check` passaram. Metro respondeu em `/status`; ADB não encontrou aparelho conectado. Nenhum novo teste nativo realizado.
- **Próximo passo:** com aparelho conectado, seguir “Continuar a validação sem Gemini” em `TESTING.md`. Escolha de nova feature permanece aberta; o roadmap não autoriza implementá-la automaticamente.
- **Backup:** `3d0fd79` (roteiro e decisão de uso local) publicado em `origin/docs/local-work-continuation`; este registro do PR também será publicado no encerramento.

## Sessão de 03/10/2026 — ajustes do front sem celular

- **Branch:** `feat/local-ui-polish`, criada de `develop` atualizado em `1f1919d`, após confirmar a integração do PR #12.
- **PR:** [#13 — melhora do front local e preview web](https://github.com/NeytanBelisario/Gardenfy/pull/13), aberto para `develop`; integração pendente.
- **Escopo autorizado:** melhorar o front e a experiência dos fluxos locais sem depender do celular ou Gemini.
- **Entrega:** home com resumo e cards compactos; barra com rotas existentes e estado ativo; catálogo priorizado, quantidade real, busca vazia, fallback de fotos e layout de uma coluna em tela estreita/texto ampliado; cadastro e detalhes com textos em português. Perfil mostra contagens e atalhos reais; identidade fixa, conquistas/rank fictícios e botões sem ação foram retirados da interface. Perfil editável continua pendente.
- **Web:** o preview inicialmente falhou ao importar Viro nativo (`requireNativeComponent` ausente). Adicionado `PlantArScreen.web.tsx`, sem importar Viro, com explicação e retorno aos jardins. Export estático web aprovado após a correção; isso não comprova interação ou compatibilidade web completa.
- **Etapas publicadas:** `a394f67` (telas e navegação), `01f600a` (fallback web, métricas parciais e responsividade) e `e4ff997` (documentação/validação) em `origin/feat/local-ui-polish`. Este registro do PR também será publicado ao encerrar.
- **Checks:** `npm run check` aprovado com TypeScript, lint sem avisos e 94 testes; export conjunto Android/web aprovado com 12 rotas estáticas; 13 links locais e `git diff --check` passaram. Novo APK não foi compilado: alterações são de interface/JS, sem módulos nativos novos.
- **Preview local:** Metro web ativo em `http://localhost:8082`. Requisições HTTP para home, perfil, AR e criação responderam 200 após reiniciar o servidor com o novo arquivo por plataforma. Isso valida a resposta do servidor; bootstrap/hidratação e interações do cliente não foram verificados em navegador.
- **Limites:** nenhum aparelho conectado nem navegador disponível pela ferramenta de automação; inspeção visual, cliques/toques, teclado e leitor de tela não executados. Nenhuma chamada Gemini, mudança de schema, dependência ou segredo.
- **Próximo passo:** revisar/integrar o PR e executar “Roteiro dos ajustes de front — uso local” em `TESTING.md`, no navegador disponível ao usuário e depois no Android.

## Modelo para próximas sessões

- Data e branch:
- PR / item do roadmap:
- Etapas concluídas:
- Validação executada e resultado:
- Limitações / pendências:
- Próximo passo concreto:
- Backup remoto (último commit enviado ou motivo de falha):
