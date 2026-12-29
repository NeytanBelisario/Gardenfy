import type { AnalysisPhoto } from '../plant-analysis/analysisService';
import { plantSpeciesName } from '../gardens/careEstimate';
import type { GardenDetails, GardenPlant } from '../gardens/types';
import { getWaterStatus } from '../gardens/watering';
import type { HealthAnalysis, HealthContext, HealthIssue, HealthKind } from './types';

const messages = {
  'sign-in-required': 'Entre na sua conta para analisar a saúde da planta.',
  'no-free-scans': 'Você já usou as análises grátis deste mês.',
  'no-credits': 'Você precisa de um crédito para a análise completa.',
  'unusable-photo': 'Não conseguimos avaliar esta foto. Fotografe a planta de perto, com boa luz. Nada foi descontado.',
  image: 'Escolha fotos JPG ou PNG menores.',
  'rate-limit': 'O limite de análises foi atingido por enquanto. Tente mais tarde. Nada foi descontado.',
  'in-progress': 'Esta análise ainda está em andamento. Aguarde um pouco.',
  conflict: 'Não foi possível repetir esta análise. Comece uma nova.',
  disabled: 'A análise de saúde ainda não está disponível.',
  configuration: 'A análise de saúde está indisponível no momento.',
  'invalid-request': 'Não foi possível enviar esta análise. Tente novamente.',
  'invalid-response': 'Não recebemos uma análise válida. Tente novamente.',
  unavailable: 'O serviço está indisponível agora. Tente novamente.',
  network: 'Não conseguimos conectar. Confira a internet e tente novamente.',
  timeout: 'A análise demorou demais. Tente novamente.',
  cancelled: 'Análise cancelada.',
} as const;
export type HealthErrorCode = keyof typeof messages;

export class PlantHealthError extends Error {
  constructor(public readonly code: HealthErrorCode) {
    super(messages[code]);
    this.name = 'PlantHealthError';
  }
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isTextList = (value: unknown) => Array.isArray(value) && value.length > 0 && value.every(isText);

function isIssue(value: unknown): value is HealthIssue {
  const issue = value as HealthIssue | null;
  return !!issue && ['pests', 'fungus', 'overwatering', 'underwatering', 'sunburn', 'low-light', 'nutrients', 'other'].includes(issue.category) &&
    ['likely', 'possible'].includes(issue.likelihood) && isText(issue.title) && isText(issue.evidence) && isTextList(issue.actions);
}

/** Also validates saved analyses read from the history. */
export function isHealthAnalysis(value: unknown): value is HealthAnalysis {
  const data = value as HealthAnalysis | null;
  if (!data || typeof data !== 'object' || !isText(data.requestId) || data.source !== 'ai' || !isText(data.model) ||
    !Number.isFinite(Date.parse(data.generatedAt)) || !['healthy', 'attention', 'critical'].includes(data.condition) || !isText(data.summary) ||
    !Array.isArray(data.issues) || !data.issues.every(isIssue) || (data.seekHelp !== undefined && !isText(data.seekHelp))) return false;
  if (data.kind === 'basic') return true;
  return data.kind === 'complete' && ['improved', 'stable', 'worse', 'unknown'].includes(data.evolution?.trend ?? '') && isText(data.evolution?.note) &&
    Array.isArray(data.plan) && data.plan.length > 0 && data.plan.every((step) => ['today', 'week', 'month'].includes(step?.when) && isText(step.action));
}

/** Care facts that help tell apart problems that look the same in a photo. */
export function buildHealthContext(plant: GardenPlant, garden: Pick<GardenDetails, 'environment'>, now = new Date()): HealthContext {
  const water = getWaterStatus(plant, now);
  const species = plantSpeciesName(plant);
  return {
    environment: garden.environment,
    ...(species ? { scientificName: species } : {}),
    ...(water.daysSince !== undefined ? { daysSinceWatering: water.daysSince } : {}),
    ...(water.plan ? { wateringIntervalDays: water.plan.intervalDays } : {}),
    ...(plant.lightSpot ? { lightSpot: plant.lightSpot } : {}),
  };
}

export type HealthRequest = {
  /** UUID. Reuse it when retrying the same photos: a finished analysis comes back without a new charge. */
  requestId: string;
  kind: HealthKind;
  /** One for basic, up to three for complete, oldest first. */
  photos: (AnalysisPhoto & { takenAt?: string })[];
  plantRef?: string;
  context?: HealthContext;
};

type Options = {
  url?: string;
  publishableKey?: string;
  getAccessToken: () => Promise<string | undefined>;
  request?: (input: string, init: RequestInit) => Promise<Response>;
  timeoutMs?: number;
};

export function createHealthClient({ url, publishableKey, getAccessToken, request = fetch, timeoutMs = 90_000 }: Options) {
  return async (input: HealthRequest, signal?: AbortSignal): Promise<HealthAnalysis> => {
    if (!url || !publishableKey) throw new PlantHealthError('configuration');
    if (signal?.aborted) throw new PlantHealthError('cancelled');
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
    try {
      const token = await getAccessToken();
      if (!token) throw new PlantHealthError('sign-in-required');
      const response = await request(`${url.replace(/\/+$/, '')}/functions/v1/analyze-health`, {
        method: 'POST',
        headers: { apikey: publishableKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, photos: input.photos.map(({ base64, mimeType, takenAt }) => ({ base64, mimeType, takenAt })) }),
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => null) as { error?: unknown } | null;
      if (controller.signal.aborted) throw new PlantHealthError(timedOut ? 'timeout' : 'cancelled');
      if (!response.ok) {
        const code = payload?.error;
        throw new PlantHealthError(typeof code === 'string' && Object.hasOwn(messages, code) ? code as HealthErrorCode : response.status === 429 ? 'rate-limit' : 'unavailable');
      }
      if (!isHealthAnalysis(payload) || payload.kind !== input.kind) throw new PlantHealthError('invalid-response');
      return payload;
    } catch (error) {
      if (error instanceof PlantHealthError) throw error;
      throw new PlantHealthError(timedOut ? 'timeout' : controller.signal.aborted ? 'cancelled' : 'network');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  };
}
