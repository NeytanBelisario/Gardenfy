# Política de privacidade do Gardenfy

> **Rascunho para revisão (versão 1.4.0 em desenvolvimento).** Antes de publicar na Play Store, confira se o texto continua batendo com o app.

Última atualização: 28 de dezembro de 2026.

O Gardenfy é um app para cuidar de plantas: você organiza jardins, registra regas e recebe lembretes. Esta política explica quais dados o app usa, para quê, com quem eles são compartilhados e como você pode apagá-los. Ela segue a Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD).

**Responsável pelos dados:** Diony Rinker
**Contato:** [dionyrinker40@gmail.com](mailto:dionyrinker40@gmail.com)

## Resumo

- A conta é opcional. Não há anúncios nem rastreamento de uso. Nada é vendido.
- Seus jardins, plantas, fotos, histórico de cuidados e lembretes são salvos no aparelho.
- Só saem do aparelho, e só quando você usa o recurso:
  - a **foto** que você manda identificar, sem os dados de localização;
  - o **nome da espécie**, para buscar a referência de cuidados.
  - os **jardins, cuidados e fotos**, sincronizados quando você usa uma conta e há conexão.
- Se o app quebrar, um **relatório técnico da falha** vai ao Sentry, sem seus jardins, plantas ou fotos.

## 1. Dados que ficam no seu aparelho

| Dado | Para quê |
|---|---|
| Jardins, plantas, apelidos e descrições | Organizar suas plantas |
| Fotos das plantas | Mostrar a foto de cada planta |
| Regas, adubações e identificações | Histórico, barras de água e luz e o "Para hoje" |
| Preferências de lembrete | Agendar a notificação diária |

Os dados armazenados no aparelho são apagados quando você exclui o jardim ou a planta, limpa os dados do app nas configurações do Android ou desinstala o app. Ao excluir um jardim no uso com conta, a remoção vai para a nuvem na próxima sincronização.

## 2. Dados enviados quando você usa um recurso

### Conta opcional

- O Supabase Auth recebe o nome de usuário e o e-mail para criar a conta. A senha é tratada pelo Supabase Auth, e o app guarda a sessão no aparelho para manter a entrada.
- O e-mail é usado para confirmar o cadastro, entrar e recuperar o acesso.
- Se você escolher entrar com Google, o Google autentica a conta e o Supabase Auth recebe a identidade básica usada na entrada, incluindo nome e e-mail.
- Para excluir a conta, vá a **Perfil → Sua conta → Excluir conta** e confirme conforme o método de entrada. A página `/delete-account` na versão web também encaminha para esse fluxo.
- A base legal é a execução do serviço solicitado (LGPD, art. 7º, V).

### Sincronização dos jardins

Quando você usa uma conta, o Supabase guarda jardins, plantas, cuidados e fotos para disponibilizá-los nas suas instalações do Gardenfy. Só a conta associada pode consultar esse acervo. As mudanças ficam no aparelho enquanto não houver conexão. A exclusão da conta remove seu acervo na nuvem e o cache da conta neste aparelho. Os jardins de visitante são separados.

### Identificação por foto (Pl@ntNet)

- **O que é enviado:** a foto que você tirou ou escolheu.
- **Caminho:** a foto passa pelo servidor do Gardenfy (Supabase) e segue para o serviço [Pl@ntNet](https://plantnet.org), mantido por instituições de pesquisa francesas.
- **Metadados removidos:** antes de a foto sair do nosso servidor, apagamos localização (GPS), modelo do aparelho, datas e comentários gravados na imagem.
- **Retenção:** o servidor do Gardenfy não guarda a foto. O Pl@ntNet a processa conforme os [termos e a política de privacidade dele](https://my.plantnet.org/).
- **Para quê:** sugerir a espécie da planta.
- **Base legal:** execução do serviço que você pediu (LGPD, art. 7º, V).

### Referência de cuidados (estimativa da IA)

- **O que é enviado:** só o nome científico e, se houver, o nome popular da espécie. Nunca a foto, o apelido da planta ou qualquer dado seu.
- **Quando:** só para espécies que não têm ficha própria no app.
- **Caminho:** o pedido vai ao servidor do Gardenfy e, se a espécie ainda não estiver salva, ao Gemini (Google).
- **Retenção:** a resposta fica salva por espécie no nosso servidor, sem ligação com quem pediu, para não consultar a IA de novo.
- **Uso pelo Google:** no plano gratuito, o Google pode usar o conteúdo enviado (o nome da espécie) para melhorar os serviços dele.
- **Para quê:** estimar a frequência de rega e a luz adequada. O app sempre mostra isso como "Estimativa da IA", não como medição.
- **Base legal:** execução do serviço (art. 7º, V).

### Proteção contra abuso

Para limitar o número de pedidos e proteger as cotas gratuitas, o servidor usa o endereço IP de quem faz o pedido.

- **Como é guardado:** só um código derivado do IP (hash com chave secreta) e um contador. O IP em si não é guardado.
- **Retenção:** esse registro é apagado automaticamente em até 2 dias.
- **Registros do provedor:** a Supabase, que hospeda o servidor, mantém registros técnicos de acesso (como IP e horário) por um período curto, conforme a política dela.
- **Base legal:** legítimo interesse em manter o serviço disponível e seguro (art. 7º, IX).

### Relatório de falhas (Sentry)

- **O que é enviado:** quando o app quebra, um relatório técnico com a mensagem do erro, o trecho do código onde ele aconteceu, as últimas telas abertas, a versão do app e o modelo e o sistema do aparelho.
- **O que não é enviado:** jardins, plantas, apelidos, fotos, histórico de cuidados, o conteúdo dos logs do app e o endereço IP. Endereços de requisições vão sem os parâmetros.
- **Quando:** só em falhas. Não há medição de desempenho, gravação de tela nem rastreamento de uso.
- **Retenção:** o Sentry apaga os relatórios automaticamente ao fim do prazo de retenção do plano contratado.
- **Para quê:** descobrir e corrigir falhas.
- **Base legal:** legítimo interesse em manter o app funcionando (art. 7º, IX).

### Atualizações do app

O app consulta os servidores da Expo para baixar correções. Essa consulta revela dados técnicos: endereço IP, versão do app e sistema operacional.

## 3. Permissões do aparelho

- **Câmera e fotos:** só quando você toca em "Tirar foto" ou "Galeria" para identificar uma planta.
- **Notificações:** só se você ativar os lembretes. Os lembretes são agendados no próprio aparelho; não usamos notificações enviadas por servidor.

## 4. Compartilhamento e transferência internacional

Os dados enviados (foto sem metadados, nome da espécie, relatórios de falha e dados técnicos de acesso) são processados por:

- **Supabase:** hospedagem do servidor e autenticação.
- **Pl@ntNet:** França.
- **Google:** Gemini.
- **Sentry:** relatórios de falha, Estados Unidos.
- **Expo:** atualizações.

Esses fornecedores podem tratar os dados fora do Brasil. Não compartilhamos dados com outros terceiros, não fazemos publicidade e não vendemos dados.

## 5. Crianças

Crianças podem usar os recursos locais com acompanhamento de um responsável, que deve conhecer os recursos de identificação por foto descritos acima. A criação de uma conta é opcional e envolve os dados descritos na seção de conta.

## 6. Seus direitos

Pela LGPD, você pode pedir confirmação, acesso, correção, anonimização ou eliminação dos seus dados, além de informações sobre compartilhamento.

- **Dados no aparelho:** você tem controle direto, pelo app (editar ou excluir plantas e jardins) ou pelas configurações do Android.
- **Dados da conta:** você pode excluí-los pelo app ou falar com o contato acima sobre seus direitos.
- **Reclamações:** você também pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).

## 7. Mudanças nesta política

Quando o app passar a tratar dados de outro jeito, esta política será atualizada antes da mudança, com nova data no topo. A sincronização na nuvem vai exigir uma revisão desta política.
