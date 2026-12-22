export type GardenAccess = { plus: boolean; credits: number; analysesEnabled: boolean };
export const noGardenAccess: GardenAccess = { plus: false, credits: 0, analysesEnabled: false };

export function parseGardenAccess(value: unknown): GardenAccess {
  const row = Array.isArray(value) ? value[0] : undefined;
  if (!row || typeof row.is_plus !== 'boolean' || !Number.isSafeInteger(row.analysis_credits) || row.analysis_credits < 0 || typeof row.analyses_enabled !== 'boolean') {
    throw new Error('Acesso indisponível.');
  }
  return { plus: row.is_plus, credits: row.analysis_credits, analysesEnabled: row.analyses_enabled };
}
