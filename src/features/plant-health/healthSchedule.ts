import { calendarDaysBetween } from '../gardens/watering';
import type { HealthAccess, HealthAnalysis, HealthCondition, HealthKind } from './types';

/** Suggested days between scans. A suggestion of the app, not an AI estimate. */
export const HEALTH_INTERVAL_DAYS = 7;

export type HealthSchedule =
  | { state: 'none'; progress: 0 }
  | { state: 'due' | 'soon' | 'ok'; daysSince: number; daysUntil: number; nextAt: Date; /** 1 when it is time to scan again. */ progress: number };

export function getHealthSchedule(latest: HealthAnalysis | undefined, now = new Date()): HealthSchedule {
  if (!latest) return { state: 'none', progress: 0 };
  const last = new Date(latest.generatedAt);
  const daysSince = Math.max(0, calendarDaysBetween(last, now));
  const daysUntil = HEALTH_INTERVAL_DAYS - daysSince;
  return {
    state: daysUntil <= 0 ? 'due' : daysUntil === 1 ? 'soon' : 'ok', daysSince, daysUntil,
    nextAt: new Date(last.getFullYear(), last.getMonth(), last.getDate() + HEALTH_INTERVAL_DAYS),
    progress: Math.min(1, daysSince / HEALTH_INTERVAL_DAYS),
  };
}

/** Never analyzed counts as pending, after the ones already due. */
export const isHealthPending = (schedule: HealthSchedule) => schedule.state === 'due' || schedule.state === 'none';

export function describeNextScan(schedule: HealthSchedule) {
  if (schedule.state === 'none') return 'Primeira análise';
  if (schedule.state === 'due') return 'Escanear hoje';
  return schedule.state === 'soon' ? 'Escanear amanhã' : `Escanear em ${schedule.daysUntil} dias`;
}

export function describeLastScan(schedule: HealthSchedule) {
  if (schedule.state === 'none') return 'Nenhuma análise ainda';
  if (schedule.daysSince === 0) return 'Última análise hoje';
  return schedule.daysSince === 1 ? 'Última análise ontem' : `Última análise há ${schedule.daysSince} dias`;
}

export type ScanOffer = { kind: HealthKind; available: boolean; label: string };

/** One button for everyone: free scans go first, then a complete analysis for one credit. */
export function getScanOffer(access: HealthAccess): ScanOffer {
  if (access.freeRemaining > 0) {
    return { kind: 'basic', available: true, label: `${access.freeRemaining} ${access.freeRemaining === 1 ? 'análise grátis' : 'análises grátis'} este mês` };
  }
  const balance = `${access.credits} ${access.credits === 1 ? 'crédito' : 'créditos'}`;
  return { kind: 'complete', available: access.credits > 0, label: `1 crédito por análise · Saldo: ${balance}` };
}

export const conditionTitles: Record<HealthCondition, string> = {
  healthy: 'Sem alterações visuais evidentes',
  attention: 'Sinais que pedem atenção',
  critical: 'Precisa de cuidado agora',
};
