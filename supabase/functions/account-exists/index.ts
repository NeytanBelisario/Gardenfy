import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import { consumeQuota, createAdminClient } from '../_shared/quota.ts';
import { FunctionError } from '../_shared/core.ts';
import { parseAccountEmail } from './core.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { ...cors, ...headers } });

// The answer reveals who has an account, so both limits are kept low on purpose.
const lookup = withSupabase({ auth: 'publishable' }, async (request) => {
  if (request.method !== 'POST') return json({ error: 'method-not-allowed' }, 405, { Allow: 'POST, OPTIONS' });
  try {
    const salt = Deno.env.get('ANALYSIS_RATE_LIMIT_SALT')?.trim();
    if (!salt) throw new FunctionError('configuration', 500);
    if (Number(request.headers.get('content-length')) > 1024) return json({ error: 'invalid-request' }, 413);
    const email = parseAccountEmail(await request.json().catch(() => null));
    if (!email) return json({ error: 'invalid-request' }, 400);
    await consumeQuota(request, salt, { scope: 'account', perClientLimit: 10, dailyBudget: { key: 'account-global', limit: 300 } });
    const { data, error } = await createAdminClient().rpc('account_exists', { p_email: email });
    if (error || typeof data !== 'boolean') throw new FunctionError('unavailable', 503);
    return json({ exists: data });
  } catch (error) {
    const safe = error instanceof FunctionError ? error : new FunctionError('unavailable', 503);
    return json({ error: safe.code }, safe.status, safe.retryAfter ? { 'Retry-After': String(safe.retryAfter) } : {});
  }
});

export default { fetch(request: Request) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  return lookup(request);
} };
