// Entry point for the screens. See docs/HEALTH_API.md.
import { ENV } from '../../constants/env';
import { accountClient } from '../account/auth';
import type { Rewards } from '../gardens/rewards';
import { buildPointsSync, parseHealthAccess, parseRedeemOutcome } from './healthAccess';
import { createHealthClient, isHealthAnalysis, PlantHealthError } from './healthService';
import type { HealthAnalysis } from './types';

export * from './types';
export { buildHealthContext, PlantHealthError, type HealthRequest } from './healthService';
export type { RedeemOutcome } from './healthAccess';

export const analyzePlantHealth = createHealthClient({
  url: ENV.supabaseUrl,
  publishableKey: ENV.supabasePublishableKey,
  getAccessToken: async () => (await accountClient?.auth.getSession())?.data.session?.access_token,
});

async function call(name: string, args?: Record<string, unknown>) {
  if (!accountClient) throw new PlantHealthError('configuration');
  const { data, error } = await accountClient.rpc(name, args);
  // PGRST202: the server does not have this function yet.
  if (error) throw new PlantHealthError(error.code === 'PGRST202' ? 'disabled' : error.code === '28000' || error.code === '42501' ? 'sign-in-required' : 'unavailable');
  return data as unknown;
}

export async function getHealthAccess() {
  return parseHealthAccess(await call('get_health_access'));
}

/** Sends the device wallet to the account. Safe to repeat; call it before showing or spending points. */
export async function syncPoints(rewards: Rewards) {
  await call('sync_points', buildPointsSync(rewards));
}

/** Reuse the same UUID when retrying after a connection failure, or the points are spent twice. */
export async function redeemAnalysisCredit(requestId: string) {
  return parseRedeemOutcome(await call('redeem_analysis_credit', { p_request_id: requestId }));
}

/** Newest first. Without `plantRef`, returns every analysis of the account. */
export async function listHealthAnalyses(plantRef?: string): Promise<HealthAnalysis[]> {
  if (!accountClient) throw new PlantHealthError('configuration');
  let query = accountClient.from('health_analyses').select('result').eq('status', 'done').not('result', 'is', null);
  if (plantRef) query = query.eq('plant_ref', plantRef);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(50);
  if (error) throw new PlantHealthError('unavailable');
  return data.map((row) => row.result as unknown).filter(isHealthAnalysis);
}

/** Last analysis of each plant, by plant id. */
export async function listLatestHealth(): Promise<Record<string, HealthAnalysis>> {
  if (!accountClient) throw new PlantHealthError('configuration');
  const { data, error } = await accountClient.from('health_analyses').select('plant_ref, result').eq('status', 'done').not('result', 'is', null)
    .not('plant_ref', 'is', null).order('created_at', { ascending: false }).limit(500);
  if (error) throw new PlantHealthError(error.code === 'PGRST205' ? 'disabled' : 'unavailable');
  const latest: Record<string, HealthAnalysis> = {};
  for (const row of data) if (!(row.plant_ref in latest) && isHealthAnalysis(row.result)) latest[row.plant_ref] = row.result;
  return latest;
}

/** Erases the saved answer. It does not give the scan or the credit back. */
export async function deleteHealthAnalysis(requestId: string) {
  await call('delete_health_analysis', { p_id: requestId });
}
