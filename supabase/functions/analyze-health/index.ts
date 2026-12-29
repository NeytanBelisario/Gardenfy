import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import { consumeQuota, createAdminClient } from '../_shared/quota.ts';
import { FunctionError } from '../_shared/core.ts';
import { parseIdentificationRequest } from '../identify-plant/core.ts';
import { DEFAULT_BASIC_MODEL, DEFAULT_COMPLETE_MODEL, HealthError, MAX_HEALTH_BASE64, parseHealthRequest, requestHealth, withFallback, type PreviousHealth } from './core.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { ...cors, ...headers } });

// Shares the Gemini key with estimate-care; kept low until a paid budget is set.
const HEALTH_DAILY_BUDGET = 60;

const refusals: Record<string, number> = { disabled: 503, 'no-free-scans': 402, 'no-credits': 402, 'in-progress': 409, conflict: 409 };

const analyze = withSupabase({ auth: 'publishable' }, async (request) => {
  if (request.method !== 'POST') return json({ error: 'method-not-allowed' }, 405, { Allow: 'POST, OPTIONS' });
  let release: (() => Promise<unknown>) | undefined;
  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
    const salt = Deno.env.get('ANALYSIS_RATE_LIMIT_SALT')?.trim();
    if (!apiKey || !salt) throw new HealthError('configuration', 500);
    if (Number(request.headers.get('content-length')) > MAX_HEALTH_BASE64 + 8192) throw new HealthError('image', 413);

    const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return json({ error: 'sign-in-required' }, 401);
    const admin = createAdminClient();
    const { data: auth } = await admin.auth.getUser(token);
    if (!auth.user) return json({ error: 'sign-in-required' }, 401);
    const userId = auth.user.id;

    const input = parseHealthRequest(await request.json().catch(() => null), parseIdentificationRequest);
    const begun = await admin.rpc('begin_health_analysis', { p_user_id: userId, p_id: input.requestId, p_kind: input.kind, p_plant_ref: input.plantRef ?? null });
    const reservation = begun.data?.[0];
    if (begun.error || !reservation) throw new HealthError('unavailable', 503);
    if (reservation.outcome === 'done') return json(reservation.result);
    if (reservation.outcome !== 'started') return json({ error: reservation.outcome }, refusals[reservation.outcome] ?? 503);
    release = async () => await admin.rpc('cancel_health_analysis', { p_user_id: userId, p_id: input.requestId });

    await consumeQuota(request, salt, { scope: 'health', perClientLimit: 10, dailyBudget: { key: 'health-global', limit: HEALTH_DAILY_BUDGET } });

    let previous: PreviousHealth | undefined;
    if (input.kind === 'complete' && input.plantRef) {
      const { data } = await admin.from('health_analyses').select('result').eq('user_id', userId).eq('plant_ref', input.plantRef)
        .eq('status', 'done').not('result', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle();
      previous = data?.result as PreviousHealth | undefined;
    }

    const basicModel = Deno.env.get('GEMINI_HEALTH_MODEL')?.trim() || DEFAULT_BASIC_MODEL;
    const models = input.kind === 'basic' ? [basicModel] : [Deno.env.get('GEMINI_HEALTH_COMPLETE_MODEL')?.trim() || DEFAULT_COMPLETE_MODEL, basicModel];
    const payload = await withFallback(models, (model) => {
      if (request.signal.aborted) throw new HealthError('invalid-request', 400, undefined, 'cancelled');
      return requestHealth(input, apiKey, model, AbortSignal.any([request.signal, AbortSignal.timeout(38_000)]), previous);
    }, (model, error) => console.error('health model failed', model, error.code, error.reason));
    const saved = await admin.rpc('finish_health_analysis', { p_user_id: userId, p_id: input.requestId, p_result: payload });
    // The answer is still delivered; the reservation expires by itself and is refunded.
    if (saved.error) console.error('health result not saved');
    release = undefined;
    return json(payload);
  } catch (error) {
    // A failure never costs the person a scan or a credit.
    try { await release?.(); } catch { /* The database refunds stale reservations. */ }
    const safe = error instanceof HealthError || error instanceof FunctionError ? error : new HealthError('unavailable', 503);
    return json({ error: safe.code }, safe.status, safe.retryAfter ? { 'Retry-After': String(safe.retryAfter) } : {});
  }
});

export default { fetch(request: Request) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  return analyze(request);
} };
