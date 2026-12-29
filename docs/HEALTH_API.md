# Saúde da planta: telas e serviços

## Telas

| Onde | Componente |
|---|---|
| Início | `HomeHealthCard`: plantas pendentes de todos os jardins |
| Jardim | `GardenHealthCard` e `GardenPlantCard`: análises em dia e botão de escanear |
| Planta | `PlantHealthCard`: última análise, próxima data, custo e resultado |
| Painel | `HealthSheet`, aberto por `openHealthSheet({ gardenId, plantId, view })`: escanear, trocar pontos, resultado e histórico |

- O intervalo sugerido é de 7 dias, em `HEALTH_INTERVAL_DAYS` (`healthSchedule.ts`). É regra do app, por isso não leva o selo da IA, e não impede escanear antes.
- Um botão só: usa as grátis primeiro (básica) e depois faz a completa por 1 crédito (`getScanOffer`).
- `healthStore.ts` guarda no aparelho a última análise de cada planta, por conta. Sem a função no servidor, ou com ela desligada, a planta mostra Em breve e as outras telas ficam sem o recurso.
- A primeira foto de cada análise vai para o álbum em Evolução.

Tudo o que as telas precisam sai de `src/features/plant-health`. As telas não chamam o Gemini nem calculam saldo ou limites.

## Regras do produto

| | Básica (`basic`) | Completa (`complete`) |
|---|---|---|
| Fotos | 1 | 1 a 3, da mais antiga para a mais nova |
| Resposta | Condição, resumo e até 3 possíveis problemas com o que fazer | O mesmo, mais evolução e plano de recuperação |
| Custo | 5 grátis por mês | 1 crédito |

- Exige conta. Um crédito custa 60 pontos, com até 4 trocas por mês. Leia os valores de `getHealthAccess()`, porque podem mudar no servidor.
- Falha, foto ruim ou cancelamento não gastam análise nem crédito. Se a conexão cair, o estorno pode levar até 5 minutos.
- Mostre sempre "Estimativa da IA". Use `likely` como "Provável" e `possible` como "Possível". Não mostre percentuais nem a palavra diagnóstico.
- Antes de abrir a câmera ou a galeria, informe que a foto será enviada ao Google Gemini.

## Funções

```ts
import {
  analyzePlantHealth, buildHealthContext, deleteHealthAnalysis, getHealthAccess,
  listHealthAnalyses, redeemAnalysisCredit, syncPoints, PlantHealthError,
} from '../features/plant-health';
import * as Crypto from 'expo-crypto';

const access = await getHealthAccess();
// { enabled, freeRemaining, credits, points, pointsPerCredit, redeemsRemaining, renewsAt }

const requestId = Crypto.randomUUID(); // guarde e reutilize ao tentar de novo com as mesmas fotos
const analysis = await analyzePlantHealth({
  requestId,
  kind: 'basic',
  photos: [photo],                              // AnalysisPhoto de usePlantPhotoRequest; takenAt opcional (ISO)
  plantRef: plant.id,                           // omita para uma planta fora do jardim
  context: buildHealthContext(plant, garden),   // rega, luz e espécie registradas
}, abortController.signal);

await syncPoints(rewards);                      // rewards de useGardensState()
const outcome = await redeemAnalysisCredit(Crypto.randomUUID());
// 'redeemed' | 'insufficient-points' | 'monthly-limit' | 'disabled'

const history = await listHealthAnalyses(plant.id); // mais novas primeiro, até 50
await deleteHealthAnalysis(history[0].requestId);   // apaga o conteúdo, não devolve a análise
```

O formato completo da resposta está em `src/features/plant-health/types.ts`. As fotos não ficam no servidor. Para mostrá-las no histórico, salve no álbum da planta.

## Erros

As chamadas lançam `PlantHealthError`, com `message` pronta em português e `code`:

| `code` | O que a tela faz |
|---|---|
| `sign-in-required` | Abrir a entrada na conta |
| `no-free-scans` | Mostrar `renewsAt` e oferecer a completa |
| `no-credits` | Oferecer a troca de pontos |
| `unusable-photo`, `image` | Pedir outra foto |
| `in-progress` | Esperar e repetir com o mesmo `requestId` |
| `timeout`, `network`, `unavailable`, `invalid-response`, `rate-limit` | Permitir tentar de novo com o mesmo `requestId` |
| `conflict` | Começar outra análise, com novo `requestId` |
| `disabled`, `configuration` | Mostrar Em breve |
| `cancelled` | Voltar sem mensagem de erro |

## Pontos

- O saldo do aparelho (`pointBalance`) e o da conta (`access.points`) podem ser diferentes. Só o da conta compra créditos. Chame `syncPoints` antes de mostrar a troca.
- O servidor recebe os últimos 30 dias e aplica os mesmos tetos do app: 5 regas por dia, um bônus por dia e cada conquista uma vez.
- Corrigir uma rega desconta pontos no aparelho, mas não na conta. Registrar de novo não rende duas vezes.
- O servidor não tem como provar que a rega aconteceu. Os tetos diários e o limite mensal de trocas contêm o abuso.

## Teste com fotos

1. Coloque de 5 a 10 fotos em `health-photos/`, com o problema no nome, como `falta-de-agua-1.jpg`. A pasta é ignorada pelo Git.
2. Crie `.env.health.local`, também ignorado, com `GEMINI_API_KEY=...`. Não envie a chave pelo chat.
3. Rode `npx tsx --env-file=.env.health.local scripts/health-compare.ts health-photos`.

Cada foto usa uma chamada. O script recusa mais de 10.

## Publicação

Migração e função publicadas em produção em 29/12/2026. Os comandos abaixo valem para novas versões e exigem autorização do usuário. A migração `20261228230000`, do PR #42, precisa estar presente ao rodar o `db push`.

```bash
npx --yes deno@2.9.6 check --frozen --config supabase/functions/analyze-health/deno.json supabase/functions/analyze-health/index.ts
npx supabase db push --linked --dry-run
npx supabase db push --linked
npx supabase functions deploy analyze-health --use-api
```

A função usa os secrets `GEMINI_API_KEY` e `ANALYSIS_RATE_LIMIT_SALT`, já existentes. `GEMINI_HEALTH_MODEL` e `GEMINI_HEALTH_COMPLETE_MODEL` são opcionais; o padrão das duas análises é `gemini-3.5-flash-lite`. O `gemini-3.8-flash` passou do tempo limite nos testes reais.

Se a completa usar outro modelo e ele estiver indisponível ou lento, a função tenta o da básica. Os logs trazem só o modelo e o motivo técnico.

A análise está ligada desde 29/12/2026. Para desligar em uma emergência, use o SQL Editor:

```sql
update public.garden_analysis_settings set enabled = false where singleton;
```
