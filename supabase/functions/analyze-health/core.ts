// Pure logic for analyze-health: request validation, prompt, Gemini call and strict parsing.
// `photos` arrive already checked and without metadata; `parsePhoto` is injected by the caller.

export type HealthKind = 'basic' | 'complete';
export type HealthErrorCode = 'configuration' | 'invalid-request' | 'image' | 'unusable-photo' | 'invalid-response' | 'rate-limit' | 'unavailable';

export class HealthError extends Error {
  constructor(public readonly code: HealthErrorCode, public readonly status: number, public readonly retryAfter?: number, /** Technical cause for the logs; never holds photo, text or key. */ public readonly reason?: string) {
    super(code);
    this.name = 'HealthError';
  }
}

export const DEFAULT_BASIC_MODEL = 'gemini-3.5-flash-lite';
// gemini-3.8-flash went past the time limit in the live tests of 29/12/2026.
export const DEFAULT_COMPLETE_MODEL = DEFAULT_BASIC_MODEL;
export const MAX_COMPLETE_PHOTOS = 3;
export const MAX_HEALTH_BASE64 = 12 * 1024 * 1024;

export const issueCategories = ['pests', 'fungus', 'overwatering', 'underwatering', 'sunburn', 'low-light', 'nutrients', 'other'] as const;
export const conditions = ['healthy', 'attention', 'critical'] as const;
export const likelihoods = ['likely', 'possible'] as const;
export const evolutions = ['improved', 'stable', 'worse', 'unknown'] as const;
export const planMoments = ['today', 'week', 'month'] as const;
type OneOf<T extends readonly string[]> = T[number];

export type HealthContext = {
  scientificName?: string;
  daysSinceWatering?: number;
  wateringIntervalDays?: number;
  lightSpot?: 'sun' | 'bright' | 'shade';
  environment?: 'indoor' | 'outdoor';
};
export type HealthPhoto = { bytes: Uint8Array<ArrayBuffer>; mimeType: string; takenAt?: string };
export type HealthRequest = { requestId: string; kind: HealthKind; plantRef?: string; context: HealthContext; photos: HealthPhoto[] };
export type HealthIssue = { category: OneOf<typeof issueCategories>; title: string; likelihood: OneOf<typeof likelihoods>; evidence: string; actions: string[] };
export type HealthResult = {
  condition: OneOf<typeof conditions>;
  summary: string;
  issues: HealthIssue[];
  seekHelp?: string;
  /** Only in complete analyses. */
  evolution?: { trend: OneOf<typeof evolutions>; note: string };
  plan?: { when: OneOf<typeof planMoments>; action: string }[];
};
export type HealthPayload = HealthResult & { requestId: string; kind: HealthKind; source: 'ai'; model: string; generatedAt: string };
export type PreviousHealth = { generatedAt: string; condition: string; summary: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NAME = /^[\p{L}][\p{L}\s.'×-]{2,119}$/u;
const oneOf = <T extends string>(options: readonly T[], value: unknown): value is T => options.some((option) => option === value);

function parseContext(value: unknown): HealthContext {
  if (value === undefined) return {};
  const data = value as Record<string, unknown> | null;
  if (!data || typeof data !== 'object') throw new HealthError('invalid-request', 400);
  const days = (input: unknown, min: number, max: number) => {
    if (input === undefined) return undefined;
    if (typeof input !== 'number' || !Number.isInteger(input) || input < min || input > max) throw new HealthError('invalid-request', 400);
    return input;
  };
  const context: HealthContext = {};
  // Free text goes into the prompt, so a name that does not look like a species is dropped.
  if (typeof data.scientificName === 'string' && NAME.test(data.scientificName.trim())) context.scientificName = data.scientificName.trim();
  const since = days(data.daysSinceWatering, 0, 3650);
  const interval = days(data.wateringIntervalDays, 1, 60);
  if (since !== undefined) context.daysSinceWatering = since;
  if (interval !== undefined) context.wateringIntervalDays = interval;
  if (oneOf(['sun', 'bright', 'shade'] as const, data.lightSpot)) context.lightSpot = data.lightSpot;
  if (oneOf(['indoor', 'outdoor'] as const, data.environment)) context.environment = data.environment;
  return context;
}

export function parseHealthRequest(value: unknown, parsePhoto: (photo: unknown) => { bytes: Uint8Array<ArrayBuffer>; mimeType: string }): HealthRequest {
  const body = value as Record<string, unknown> | null;
  if (!body || typeof body !== 'object' || typeof body.requestId !== 'string' || !UUID.test(body.requestId) || !oneOf(['basic', 'complete'] as const, body.kind)) {
    throw new HealthError('invalid-request', 400);
  }
  if (body.plantRef !== undefined && (typeof body.plantRef !== 'string' || !/^[\w:-]{1,120}$/.test(body.plantRef))) throw new HealthError('invalid-request', 400);
  const limit = body.kind === 'basic' ? 1 : MAX_COMPLETE_PHOTOS;
  if (!Array.isArray(body.photos) || body.photos.length < 1 || body.photos.length > limit) throw new HealthError('invalid-request', 400);
  const size = body.photos.reduce((total: number, photo) => total + (typeof photo?.base64 === 'string' ? photo.base64.length : 0), 0);
  if (size > MAX_HEALTH_BASE64) throw new HealthError('image', 413);
  const context = parseContext(body.context);
  const photos = body.photos.map((item): HealthPhoto => {
    const takenAt = item?.takenAt;
    if (takenAt !== undefined && (typeof takenAt !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(takenAt) || !Number.isFinite(Date.parse(takenAt)))) throw new HealthError('invalid-request', 400);
    let photo;
    try { photo = parsePhoto(item); } catch { throw new HealthError('image', 400); }
    return { ...photo, ...(takenAt ? { takenAt: takenAt.slice(0, 10) } : {}) };
  });
  return { requestId: body.requestId.toLowerCase(), kind: body.kind, ...(body.plantRef ? { plantRef: body.plantRef as string } : {}), context, photos };
}

export function buildHealthPrompt(input: Pick<HealthRequest, 'kind' | 'context' | 'photos'>, previous?: PreviousHealth) {
  const { context, photos } = input;
  const light = { sun: 'sol direto', bright: 'claridade sem sol direto', shade: 'pouca luz' };
  const facts = [
    context.scientificName && `Espécie: ${context.scientificName}.`,
    context.environment && `Ambiente: ${context.environment === 'indoor' ? 'interno' : 'externo'}.`,
    context.lightSpot && `Local: ${light[context.lightSpot]}.`,
    context.daysSinceWatering !== undefined && `Dias desde a última rega registrada: ${context.daysSinceWatering}.`,
    context.wateringIntervalDays && `Frequência de rega usada: a cada ${context.wateringIntervalDays} dias.`,
  ].filter(Boolean);
  return [
    'Avalie o estado aparente da planta nas fotos para uma pessoa leiga. Responda em português do Brasil, com frases curtas.',
    'Isto é uma estimativa visual, não um diagnóstico. Descreva só o que dá para ver; não invente sintomas, medidas nem percentuais.',
    'usable=false se nenhuma parte de uma planta real aparecer (por exemplo, só um inseto, um objeto ou um desenho) ou se a foto estiver ruim demais para avaliar. Nesse caso, os outros campos não serão lidos.',
    'condition: "healthy" (sem sinal relevante; issues vazio), "attention" (há sinais a tratar) ou "critical" (risco de perder a planta).',
    'Folha velha amarelando isolada, variegação, fenestração, pontas secas ou cortadas em poucas folhas e marcas antigas cicatrizadas são normais: não trate como problema.',
    'Use "attention" só se a pessoa precisar agir agora. Se a planta está bem no geral, use "healthy" e, no máximo, cite o detalhe no summary.',
    'issues: até 3 causas, da mais para a menos provável. Cada uma precisa de um sinal visível na foto; nunca crie uma causa só a partir do ambiente, do local ou das datas informadas. likelihood "likely" só com sinal visível claro; na dúvida, "possible".',
    'Excesso e falta de água podem parecer iguais: use o histórico de rega informado e, sem certeza, peça para conferir o solo com o dedo antes de agir.',
    'evidence: o que você viu na foto. actions: de 1 a 4 passos seguros e simples. Não recomende agrotóxicos nem doses; indique um profissional se for preciso.',
    'seekHelp: quando procurar um profissional. Use texto vazio se não for necessário.',
    ...(input.kind === 'complete' ? [
      'plan: de 2 a 6 passos de recuperação ou manutenção, com when "today", "week" ou "month".',
      'evolutionTrend: compare com as fotos mais antigas ou com a avaliação anterior. Sem algo comparável, use "unknown". evolutionNote explica em uma frase.',
    ] : []),
    facts.length ? `Dados informados pela pessoa: ${facts.join(' ')}` : 'A pessoa não informou histórico de cuidados.',
    ...(photos.length > 1 || photos[0]?.takenAt ? [`Fotos, na ordem: ${photos.map((photo, index) => `${index + 1} (${photo.takenAt ?? 'sem data'})`).join(', ')}.`] : []),
    ...(input.kind === 'complete' && previous ? [`Avaliação anterior, de ${previous.generatedAt.slice(0, 10)}: ${previous.condition}. ${previous.summary}`] : []),
  ].join('\n');
}

export function healthResponseSchema(kind: HealthKind) {
  const text = { type: 'STRING' };
  const schema = {
    type: 'OBJECT',
    properties: {
      usable: { type: 'BOOLEAN' },
      condition: { type: 'STRING', enum: conditions },
      summary: text,
      issues: { type: 'ARRAY', items: { type: 'OBJECT', required: ['category', 'title', 'likelihood', 'evidence', 'actions'], properties: {
        category: { type: 'STRING', enum: issueCategories }, title: text, likelihood: { type: 'STRING', enum: likelihoods }, evidence: text, actions: { type: 'ARRAY', items: text },
      } } },
      seekHelp: text,
      ...(kind === 'complete' ? {
        evolutionTrend: { type: 'STRING', enum: evolutions }, evolutionNote: text,
        plan: { type: 'ARRAY', items: { type: 'OBJECT', required: ['when', 'action'], properties: { when: { type: 'STRING', enum: planMoments }, action: text } } },
      } : {}),
    },
    required: ['usable'],
  };
  if (kind === 'basic') return schema;
  // The complete answer has more fields. Left optional and unbounded, both models ran until the time limit.
  const { issues, plan } = schema.properties;
  const properties = {
    ...schema.properties,
    issues: { ...issues, maxItems: 3, items: { ...issues.items, properties: { ...issues.items.properties, actions: { ...issues.items.properties.actions, maxItems: 4 } } } },
    plan: { ...plan, minItems: 1, maxItems: 6 },
  };
  return { ...schema, properties, required: Object.keys(properties), propertyOrdering: Object.keys(properties) };
}

/** Validates the model output; anything outside the contract is rejected, never repaired. */
export function parseHealthOutput(value: unknown, kind: HealthKind): HealthResult {
  const invalid = (reason = 'shape') => new HealthError('invalid-response', 502, undefined, reason);
  const text = (input: unknown, max = 600) => {
    if (typeof input !== 'string' || !input.trim() || input.length > max) throw invalid('text');
    return input.trim();
  };
  const data = value as Record<string, unknown> | null;
  if (!data || typeof data !== 'object' || typeof data.usable !== 'boolean') throw invalid();
  if (!data.usable) throw new HealthError('unusable-photo', 422);
  if (!oneOf(conditions, data.condition) || !Array.isArray(data.issues) || data.issues.length > 3) throw invalid();
  const issues = data.issues.map((item): HealthIssue => {
    if (!oneOf(issueCategories, item?.category) || !oneOf(likelihoods, item.likelihood) || !Array.isArray(item.actions) || item.actions.length < 1 || item.actions.length > 4) throw invalid();
    return { category: item.category, title: text(item.title, 120), likelihood: item.likelihood, evidence: text(item.evidence), actions: item.actions.map((action: unknown) => text(action, 400)) };
  });
  const healthy = data.condition === 'healthy';
  // A healthy plant with a clear problem, or a sick one without any, contradicts itself.
  if (healthy ? issues.some((issue) => issue.likelihood === 'likely') : !issues.length) throw invalid('contradiction');
  // Remarks on a healthy plant are not problems, so they are not shown as such.
  const result: HealthResult = { condition: data.condition, summary: text(data.summary), issues: healthy ? [] : issues };
  if (typeof data.seekHelp === 'string' && data.seekHelp.trim()) result.seekHelp = text(data.seekHelp);
  if (kind === 'complete') {
    if (!oneOf(evolutions, data.evolutionTrend) || !Array.isArray(data.plan) || data.plan.length < 1 || data.plan.length > 6) throw invalid();
    result.evolution = { trend: data.evolutionTrend, note: text(data.evolutionNote) };
    result.plan = data.plan.map((step) => {
      if (!oneOf(planMoments, step?.when)) throw invalid();
      return { when: step.when, action: text(step.action, 400) };
    });
  }
  return result;
}

function toBase64(bytes: Uint8Array) {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function mapStatus(status: number) {
  if ([400, 401, 402, 403, 404].includes(status)) return new HealthError('configuration', 500, undefined, `provider ${status}`);
  if (status === 429) return new HealthError('rate-limit', 429, undefined, 'provider 429');
  return new HealthError('unavailable', 503, undefined, `provider ${status}`);
}

export async function requestHealth(input: HealthRequest, apiKey: string, model: string, signal: AbortSignal, previous?: PreviousHealth, request: typeof fetch = fetch, now = () => new Date()): Promise<HealthPayload> {
  let output: unknown;
  try {
    const response = await request(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [
          ...input.photos.map((photo) => ({ inlineData: { mimeType: photo.mimeType, data: toBase64(photo.bytes) } })),
          { text: buildHealthPrompt(input, previous) },
        ] }],
        // The default level of the complete model took longer than the request limit.
        generationConfig: { temperature: 0, thinkingConfig: { thinkingLevel: 'low' }, ...(input.kind === 'complete' ? { maxOutputTokens: 4096 } : {}), responseMimeType: 'application/json', responseSchema: healthResponseSchema(input.kind) },
      }),
      signal,
    });
    if (!response.ok) throw mapStatus(response.status);
    const payload = await response.json() as { candidates?: { finishReason?: unknown; content?: { parts?: { text?: unknown; thought?: boolean }[] } }[] } | null;
    const parts = payload?.candidates?.[0]?.content?.parts;
    const finish = payload?.candidates?.[0]?.finishReason;
    if (finish === 'MAX_TOKENS') throw new HealthError('invalid-response', 502, undefined, 'max tokens');
    output = JSON.parse(Array.isArray(parts) ? parts.map((part) => typeof part?.text === 'string' && !part.thought ? part.text : '').join('') : '');
  } catch (error) {
    if (error instanceof HealthError) throw error;
    if (error instanceof SyntaxError) throw new HealthError('invalid-response', 502, undefined, 'json');
    // Never propagate the key, provider body or photo to the caller/logs.
    throw new HealthError('unavailable', 503, undefined, signal.aborted ? 'timeout' : 'network');
  }
  return { ...parseHealthOutput(output, input.kind), requestId: input.requestId, kind: input.kind, source: 'ai', model, generatedAt: now().toISOString() };
}

/** Tries the next model when one is overloaded or slow, so a paid analysis does not depend on a single one. */
export async function withFallback<T>(models: string[], run: (model: string) => Promise<T>, onFailure: (model: string, error: HealthError) => void = () => {}): Promise<T> {
  const queue = [...new Set(models)];
  for (let index = 0; ; index++) {
    try { return await run(queue[index]); } catch (error) {
      if (!(error instanceof HealthError)) throw error;
      onFailure(queue[index], error);
      if (index === queue.length - 1 || !['unavailable', 'rate-limit'].includes(error.code)) throw error;
    }
  }
}
