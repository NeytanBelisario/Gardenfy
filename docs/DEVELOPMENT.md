# Desenvolvimento e troca de máquina

## Preparação

O projeto usa Expo 55, React Native 0.83, React 19 e TypeScript estrito, conforme `package.json`. O gerenciador é npm, com `package-lock.json` versionado.

O `postinstall` adapta o import CommonJS de `query-string` 7.1 ao decoder ESM `decode-uri-component` 0.5.0, corrigido para entradas malformadas. Use `npm ci` com scripts habilitados: `--ignore-scripts` deixa esse consumidor incompatível. O adapter é idempotente e interrompe a instalação se o import ou a versão esperada mudar; revise-o ao atualizar Expo Router/React Navigation. O override `xcode` → `uuid` 11.1.1 mantém o import CommonJS e a API `v4` usados pelo prebuild. Não alterar as versões principais de Expo/React Native com `npm audit fix --force`.

A versão de Node em `.nvmrc` é `22.22.2`, com npm `10.9.7` registrado em `package.json`. A instalação limpa foi verificada em Linux/WSL2 e no CI. APK de avaliação da 1.0 foi compilado no Windows com JDK 17/SDK 36; não confunda export do bundle, compilação do APK e execução no aparelho.

```bash
git clone https://github.com/NeytanBelisario/Gardenfy.git
cd Gardenfy
nvm install
nvm use
npm ci
cp .env.example .env
```

Se não usar nvm, instale a versão indicada em `.nvmrc` pelo seu gerenciador de Node. Configure sua identidade Git e acesso de escrita ao remoto. Nunca copie tokens para arquivos versionados.

## Ambiente e execução

### Trabalhar na primeira versão estável

O escopo vigente está em [RELEASE_1.0.md](RELEASE_1.0.md). A preparação `feat/release-v1` foi integrada em `develop` pelo PR #14. A distribuição de avaliação é a [1.0.0-beta.1](releases/1.0.0-beta.1.md); a versão estável ainda exige aceite antes da promoção para `main`. Novas tarefas seguem em branches próprias a partir de `develop` atualizado. AR fica em breve; manutenção local e identificação Pl@ntNet são a prioridade.

Jardins, catálogo, fichas de cuidados e histórico usam armazenamento local e funcionam sem configurar serviço externo. Imagens remotas têm fallback sem rede. Após adicionar uma planta, o app abre seus detalhes para registrar cuidados; edição/exclusão da planta fica nessa tela. A conta é opcional e a sincronização entre dispositivos segue em desenvolvimento.

### Configurar identificação por foto

Preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no `.env`. Ambos são valores públicos do backend. Configure `PLANTNET_API_KEY` somente nos secrets do Supabase, conforme [ANALYSIS.md](ANALYSIS.md#configurar-plantnet). Nenhuma credencial Gemini é exigida pelo fluxo novo. Cadastro pelo catálogo continua disponível quando identificação está indisponível.

Comandos existentes:

| Comando | Uso |
| --- | --- |
| `npm start` | Iniciar o servidor Expo. |
| `npm run android` | Gerar/compilar e executar o app Android; requer Android SDK e dispositivo/emulador configurado. |
| `npm run ios` | Gerar/compilar e executar o app iOS; requer macOS e Xcode. |
| `npm run web` | Tentar executar a versão web; a compatibilidade completa ainda precisa de validação. |
| `npm run typecheck` | Verificar os tipos (`tsc --noEmit`). |
| `npm run lint` | Executar ESLint com configuração Expo versionada; avisos também falham o check. |
| `npm test` | Executar testes de persistência, cuidados, histórico e análise com Node/tsx. |
| `npm run check` | Executar typecheck, lint e testes. |
| `npx supabase --version` | Conferir a CLI Supabase fixada no projeto. |
| `npx expo install --check` | Conferir compatibilidade de versões com o SDK instalado. |
| `npx expo export --platform android` | Gerar bundle JS/assets em `dist/`; não compila APK. |

AR na 1.0 é uma tela Em breve, sem Viro ou suporte AR exigido. As pastas `android/` e `ios/` são geradas e ignoradas pelo Git.

Os dados e fotos de plantas são locais; veja [PERSISTENCE.md](PERSISTENCE.md) para formato, comportamento em falhas e necessidade de reconstruir o app após instalar as dependências nativas de armazenamento.

Não use `npm run reset-project` no fluxo habitual: o script é de reset do projeto, não um comando de instalação.

## Supabase

### Conta por e-mail

1. No ambiente de teste, configure a URL do projeto e a chave publicável no `.env` pelas variáveis já usadas para identificação.
2. No Supabase Auth, habilite o provedor Email e a confirmação de cadastro. Configure o `Site URL` para uma página web válida do app. Após confirmar pelo link da mensagem, o usuário volta ao Perfil para entrar com e-mail e senha.
3. No template **Reset password**, inclua o código `{{ .Token }}` no corpo. O Gardenfy usa esse código para verificar a recuperação dentro da tela de conta. Use o SMTP do ambiente para validar entrega a destinatários externos.
4. Aplique a migração `20261207180000_add_account_deletion.sql` no ambiente de teste. Hospede `/delete-account` para iniciar o fluxo pela web e valide o endereço antes de informar o link na Play Console.
5. Valide cadastro, confirmação, entrada, sessão após reabrir, recuperação, saída e exclusão usando uma conta descartável. Confirme que um jardim criado antes da entrada continua disponível após sair da conta.

### Sincronização do acervo

1. Aplique a migração `20261228230000_add_garden_backups.sql` após as migrações de conta em um projeto de teste. O backup usa uma linha por conta, com leitura protegida por RLS, atualização condicional pela revisão anterior e exclusão em cascata. O limite da cópia é de 8 MiB.
2. No aparelho de origem, crie um jardim com foto, histórico e registros de evolução. Entre na conta e confira o estado em **Sua conta → Sincronização dos jardins**. Em outra instalação, entre na mesma conta e confira se o acervo aparece automaticamente, sem duplicar IDs.
3. Registre um cuidado sem rede e volte a conectar. Valide a sincronização dos dois aparelhos, incluindo a remoção de um jardim. Teste alterações concorrentes e confirme que o app preserva as duas versões até a escolha da pessoa. Pontos e preferências não integram o acervo enviado.
4. Valide a exclusão com uma conta descartável que tenha um acervo. Confira que a linha correspondente foi removida, o cache daquela conta foi apagado e os jardins de visitante continuam separados.

### Entrada com Google

1. No Google Auth Platform, crie um cliente OAuth do tipo **Aplicativo da Web**. Em URIs de redirecionamento autorizados, copie a URL de callback exibida pelo provedor **Google** no painel do Supabase Auth.
2. Habilite o provedor **Google** no Supabase Auth e preencha o ID e o segredo do cliente OAuth no painel. Se o app OAuth estiver em modo de teste, adicione as contas Google autorizadas a testá-lo.
3. Em **Authentication → URL Configuration**, adicione `gardenfy://account` para o app instalado e a URL web exata com o caminho `/account`, por exemplo `http://localhost:8081/account` no preview local.
4. Para testar no Android, gere um build de desenvolvimento com `expo-crypto`. No web, use HTTPS ou localhost, para que o navegador disponibilize Web Crypto. O botão fica em **Perfil → Entrar ou criar conta → Entrar com Google**.

O app usa OAuth com PKCE. O segredo do cliente fica no Supabase. O app reaproveita a sessão Supabase usada pela entrada por e-mail.

A CLI Supabase fica fixada como dependência de desenvolvimento e deve ser executada com `npx supabase`. A configuração local versionada está em `supabase/config.toml`; arquivos temporários de vínculo e ambientes locais permanecem ignorados pelo Git.

Para vincular uma nova máquina ao projeto remoto, autentique a CLI com um token pessoal de escopo mínimo e execute:

```bash
npx supabase login
npx supabase link --project-ref ukqsiclooawiqmttdobu
```

O projeto remoto precisa estar ativo para concluir o vínculo. Não versione o token, a senha do banco ou segredos usados por Edge Functions.

A função `identify-plant` aceita a chave publicável do projeto e limita cada origem a 10 tentativas por janela de uma hora. O IP é transformado em hash com salt antes de ser persistido; clientes públicos ainda podem extrair a chave publicável, portanto essa proteção limita abuso, mas não identifica uma pessoa. A identificação de plantas continua disponível sem uma sessão de conta. O endpoint legado `analyze-plant` (Gemini) foi removido do repositório; veja [ANALYSIS.md](ANALYSIS.md).

A função `identify-plant` reutiliza a proteção por origem e acrescenta orçamento de 450 tentativas/dia UTC para o app inteiro. Configure a chave pelo painel, conforme [ANALYSIS.md](ANALYSIS.md), e implante código/migrações com:

```bash
npx supabase db push --linked
npx supabase functions deploy identify-plant --use-api
npx supabase migration list --linked
```

Não passe secrets por chat ou histórico compartilhado do shell. Para validar o runtime da função:

```bash
npx --yes deno@2.9.6 check --frozen --config supabase/functions/identify-plant/deno.json supabase/functions/identify-plant/index.ts
npx --yes deno@2.9.6 check --frozen --config supabase/functions/estimate-care/deno.json supabase/functions/estimate-care/index.ts
```

### Estimativa de cuidados (`estimate-care`, 1.2.0)

Para espécies sem ficha curada, o app pede ao servidor uma referência de rega (faixa de dias) e de luz (adequação de sol direto, claridade e pouca luz). A função recebe **só** `{ scientificName, commonName? }`, consulta o cache compartilhado `care_estimates` e, se a espécie ainda não estiver lá, pergunta ao Gemini com `responseSchema` e temperatura 0. A resposta é validada no servidor (dias inteiros de 1 a 60, `min ≤ max`, pelo menos um local `ideal`) e de novo no app. Cada espécie custa uma chamada no total, não uma por usuário.

Limites: 30 pedidos por origem por hora (contador separado do `identify-plant`) e 400 chamadas novas ao Gemini por dia UTC para o app inteiro. Respostas vindas do cache não consomem cota.

Configuração (secrets pelo painel do Supabase, em **Edge Functions → Secrets**, nunca pelo chat):

- `GEMINI_API_KEY`: chave do Google AI Studio, de preferência num projeto sem faturamento. No plano gratuito o Google pode usar as requisições para melhorar os modelos; só o nome da espécie é enviado.
- `GEMINI_MODEL` (opcional): padrão `gemini-3.1-flash-lite`. Confira a lista de modelos vigente antes do deploy.
- `ANALYSIS_RATE_LIMIT_SALT`: o mesmo já usado pela identificação.

Prefira o painel ao `supabase secrets set` no PowerShell: em 10/11/2026 o cadastro pela CLI gravou um valor diferente da chave e a função respondia `configuration`. Para conferir sem expor a chave, `npx supabase secrets list` mostra o SHA-256 do valor salvo; compare com o hash da chave calculado localmente.

```bash
npx supabase db push --linked
npx supabase functions deploy estimate-care --use-api
```

Status: publicada em produção em 10/11/2026. Sem a função publicada, o app recebe `configuration`/rede, para de tentar naquela sessão e as barras continuam pedindo a frequência ao usuário, como na 1.1.

Os imports do runtime ficam fixados em `deno.json`/`deno.lock`. TypeScript e lint do app não verificam os arquivos com APIs Deno; o CI executa o check separado.

## Preparar Android

Instale JDK 17, Android Studio e os pacotes do SDK Android necessários ao SDK 55 (incluindo Platform 36, Build-Tools e Platform-Tools). Configure `JAVA_HOME` e `ANDROID_HOME` apontando para as instalações locais e inclua `platform-tools` no `PATH`. O [guia oficial de ambiente Android do Expo](https://docs.expo.dev/workflow/android-studio-emulator/) detalha os passos por sistema operacional.

Confira o ambiente antes de compilar:

```bash
java -version
adb --version
adb devices
npm run android
```

Use um aparelho físico para validar armazenamento, fotos, teclado e permissões. A compilação gera `android/`, ignorado pelo Git. Mudanças em plugins/dependências nativas exigem novo build; reiniciar Metro sozinho não atualiza os módulos instalados. Use `npm start` para iniciar Metro nas sessões seguintes, com o build nativo instalado.

No WSL2, não presuma acesso automático a SDK, JDK ou USB do Windows. Configure todas as ferramentas no ambiente em que executará a compilação, ou execute o projeto no host já preparado.

### Windows e conexão USB

No PowerShell, use `npm.cmd`/`npx.cmd` se a política de execução bloquear `npm.ps1`/`npx.ps1`, com Node e npm nas versões indicadas acima. Não é necessário mudar a política de execução do sistema.

Para servir o build debug por USB, abra Metro em um terminal:

```powershell
$env:REACT_NATIVE_PACKAGER_HOSTNAME = '127.0.0.1'
npm.cmd start -- --lan --port 8081 --max-workers 2
```

Em outro terminal, com um único aparelho autorizado conectado:

```powershell
$taskAdb = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
& $taskAdb devices -l
& $taskAdb reverse tcp:8081 tcp:8081
npm.cmd run android -- --device --no-bundler
```

`--device` permite escolher o aparelho. Quando informado diretamente, o parâmetro espera o nome exibido pelo Expo (por exemplo `SM_G781B`), não o número de série do ADB. Depois do build, confira que Metro responde em `http://127.0.0.1:8081/status` antes de abrir o app. Neste Windows, `--localhost` vinculou Metro somente a `::1`; o encaminhamento USB não alcançou o servidor por IPv4. `--lan` com o hostname acima resolveu o acesso por USB. O build debug depende de Metro; não é um APK autônomo para distribuição.

Consulte [TESTING.md](TESTING.md) para os checks, roteiro manual e limites do que foi validado.

### Gerar o APK de distribuição (EAS Build)

A partir da 1.0.0, o APK distribuído é gerado na nuvem pelo EAS Build, com o perfil `production` de `eas.json` e a chave de assinatura guardada pela Expo. Não é necessário SDK/JDK local.

```powershell
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile production
```

`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `EXPO_PUBLIC_SENTRY_DSN` ficam nas variáveis do ambiente `production` do projeto EAS, porque `.env` não é enviado ao build. O `SENTRY_AUTH_TOKEN` (token de organização do Sentry, visibilidade "secret") envia os source maps durante o build; sem ele, defina `SENTRY_DISABLE_AUTO_UPLOAD=true` ou o envio falha. O relatório de falhas só liga fora do modo de desenvolvimento e com DSN, e não roda no Expo Go. Pacote `br.com.gardenfy.app`; incremente `android.versionCode` em `app.json` a cada nova versão. Não troque as credenciais de assinatura no painel: um APK assinado com outra chave não atualiza o app instalado.

### Hotfix sem novo APK (EAS Update)

APKs gerados com `expo-updates` (a partir da 1.0.0) recebem atualizações de JavaScript e assets pelo canal `production`. Ao abrir, o app usa o código que já tem e consulta os servidores da Expo; uma atualização encontrada é baixada em segundo plano e aplicada na abertura seguinte. Nenhum dado de jardins ou plantas é enviado nessa consulta.

```powershell
npx eas-cli@latest update --channel production --environment production --message "fix: descrição"
```

- Serve para telas, textos, regras e chamadas ao Supabase. Correções da função `identify-plant` são publicadas no Supabase, sem update do app.
- Mudança nativa (dependência nativa, permissão, ícone, splash, plugin ou outras chaves de `app.json`) exige novo build. O `runtimeVersion` segue a política `appVersion`: suba `version` e `android.versionCode` antes desse build, para que updates antigos não cheguem ao APK novo e vice-versa.
- Valide o hotfix localmente antes de publicar: o update chega a todos os aparelhos do canal. Para desfazer, use `npx eas-cli@latest update:rollback`.

### Gerar APK local para avaliação

Com SDK/JDK preparados, gere o projeto nativo e compile a variante release:

```powershell
npx.cmd expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat assembleRelease --no-daemon --max-workers 2
Set-Location ..
```

O APK fica em `android/app/build/outputs/apk/release/app-release.apk`, ignorado pelo Git, com JavaScript embarcado e sem Metro. A configuração gerada usa assinatura debug: serve apenas para testes locais e não atualiza o APK distribuído, assinado pelo EAS.

Ao remover um plugin nativo, prebuild incremental pode conservar alterações antigas. Preserve a pasta nativa em um backup antes de regenerar a partir de uma pasta nova; não apague customizações. Nesta sessão, a pasta antiga foi movida para `%LOCALAPPDATA%/Gardenfy/native-backups` antes da geração sem Viro. Uma geração limpa deve ser usada no ambiente de avaliação.

### Preview do front sem celular

```powershell
npm.cmd run web -- --port 8082
```

Abra `http://localhost:8082` no navegador. AR mostra a mesma tela Em breve em todas as plataformas, sem importar módulos nativos. Os dados do navegador ficam separados dos dados do Android. Esse preview permite revisar as telas locais, mas não substitui testes de câmera, permissões, armazenamento nativo e teclado no aparelho.

Na sessão de ajustes visuais, o export web estático passou; o navegador de automação não estava disponível, portanto não houve inspeção visual ou interação no navegador. A compatibilidade web completa continua pendente.

## Fluxo de uma tarefa

Com a árvore limpa, inicie a partir da base atualizada:

```bash
git fetch origin
git switch develop
git pull --ff-only origin develop
git switch -c feat/plant-care-history
```

Faça commits por etapas revisáveis e envie a branch ao remoto:

```bash
git diff
git add <arquivos-da-etapa>
git diff --cached
git commit -m "💧 | feat: record plant watering events"
git push -u origin feat/plant-care-history
```

Repita commit/push nas etapas seguintes. Ao finalizar, abra PR para `develop`, usando o template do repo. Se GitHub CLI estiver instalado e autenticado:

```bash
gh pr create --base develop --head feat/plant-care-history --fill
```

Revise o título e a descrição para explicar a feature completa, além dos checks realizados. Também é possível abrir o PR pelo GitHub. O agente deve fazer commits, push e abertura de PR automaticamente quando tiver acesso. Merge é uma ação separada e depende de instrução específica.

Após integrar o PR, volte para `develop`, atualize-a e só então crie a próxima branch. Preserve os commits de cada etapa ao integrar, preferindo merge que mantenha esse histórico. A promoção de `develop` para `main` ocorre quando uma versão estável for aprovada.

## Retomar em outro PC

Antes de sair, atualize `docs/HANDOFF.md`, faça commit e push. Em uma máquina nova, clone e prepare o ambiente; em uma máquina já preparada, confira alterações locais antes de atualizar.

```bash
git status
git fetch origin
# Se a branch ainda não existe localmente:
git switch --track origin/feat/plant-care-history
# Se já existe, use git switch feat/plant-care-history.
git pull --ff-only
npm ci
```

Leia `AGENTS.md`, o handoff e o PR antes de continuar. Recrie `.env` fora do Git. Se houver alterações locais ou divergência de histórico, preserve-as e resolva a situação antes de atualizar; não use reset ou force push para contornar o problema.

## Critério de conclusão

Uma tarefa termina com os critérios de aceite atendidos, validação relevante registrada, documentação atualizada, commits publicados e PR aberto para `develop`. Sem acesso ao remoto, informe explicitamente o que ficou apenas local. Não marque a entrega como integrada antes do merge.
## Agenda Plus e acesso da 1.5.2

A agenda diária e semanal usa os dados locais. A agenda mensal consulta `get_garden_access` para contas conectadas e precisa da migração `20261220230000_add_garden_access.sql` no ambiente de teste. A tabela `garden_access` recebe a validade Plus e o saldo de créditos por operações administrativas no servidor. A migração cria a configuração de análises desativada. A etapa do álbum e da agenda não envia fotos para análise nem consome créditos.
