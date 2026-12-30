import type { Rewards } from '../gardens/rewards';
import type { HealthAccess } from './types';

/** The server ignores older entries, so they are not sent. */
const SYNC_DAYS = 30;

export function parseHealthAccess(value: unknown): HealthAccess {
  const row = Array.isArray(value) ? value[0] : undefined;
  const counts = [row?.free_remaining, row?.credits, row?.points, row?.points_per_credit, row?.redeems_remaining];
  if (typeof row?.enabled !== 'boolean' || !counts.every(Number.isSafeInteger) || !Number.isFinite(Date.parse(row.renews_at))) {
    throw new Error('Não foi possível consultar suas análises. Tente novamente.');
  }
  return {
    enabled: row.enabled, freeRemaining: row.free_remaining, credits: row.credits, points: row.points,
    pointsPerCredit: row.points_per_credit, redeemsRemaining: row.redeems_remaining, renewsAt: row.renews_at,
  };
}

/** Arguments of `sync_points`. Points are never sent: the server decides what each entry is worth. */
export function buildPointsSync(rewards: Rewards, now = new Date()) {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - SYNC_DAYS);
  const recent = (day: string) => {
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date) >= from;
  };
  return {
    p_water: rewards.water.filter((entry) => recent(entry.day)).map(({ day, plantId }) => ({ day, plantId })),
    p_bonuses: rewards.bonuses.filter(recent),
    p_achievements: [...rewards.achievements],
  };
}

export type RedeemOutcome = 'redeemed' | 'insufficient-points' | 'monthly-limit' | 'disabled';

export function parseRedeemOutcome(value: unknown): RedeemOutcome {
  if (value === 'redeemed' || value === 'insufficient-points' || value === 'monthly-limit' || value === 'disabled') return value;
  throw new Error('Não foi possível trocar seus pontos. Tente novamente.');
}
