import assert from 'node:assert/strict';
import test from 'node:test';

import { describeLastScan, describeNextScan, getHealthSchedule, getScanOffer, HEALTH_INTERVAL_DAYS, isHealthPending } from '../src/features/plant-health/healthSchedule';
import { createHealthStore, HEALTH_CACHE_KEY } from '../src/features/plant-health/healthStoreCore';
import { PlantHealthError } from '../src/features/plant-health/healthService';
import type { HealthAccess, HealthAnalysis } from '../src/features/plant-health/types';

const now = new Date(2026, 11, 29, 9);
const analysis = (daysAgo: number, requestId = 'r'): HealthAnalysis => ({
  requestId, kind: 'basic', source: 'ai', model: 'm', condition: 'healthy', summary: 'Ok', issues: [],
  generatedAt: new Date(2026, 11, 29 - daysAgo, 22).toISOString(),
});
const access: HealthAccess = { enabled: true, freeRemaining: 2, credits: 0, points: 0, pointsPerCredit: 60, redeemsRemaining: 4, renewsAt: '2027-01-01T03:00:00Z' };

test('schedule follows calendar days and fills the bar when the interval ends', () => {
  const at = (days: number) => getHealthSchedule(analysis(days), now);
  assert.equal(describeNextScan(at(0)), 'Escanear em 7 dias');
  assert.equal(describeLastScan(at(1)), 'Última análise ontem');
  assert.equal(describeNextScan(at(HEALTH_INTERVAL_DAYS - 1)), 'Escanear amanhã');
  assert.equal(isHealthPending(at(HEALTH_INTERVAL_DAYS - 1)), false);
  for (const days of [HEALTH_INTERVAL_DAYS, 40]) {
    assert.equal(at(days).progress, 1);
    assert.equal(at(days).state, 'due');
  }
  assert.equal(isHealthPending(getHealthSchedule(undefined, now)), true);
});

test('free scans are used before credits', () => {
  assert.equal(getScanOffer({ ...access, credits: 3 }).kind, 'basic');
  assert.deepEqual(getScanOffer({ ...access, freeRemaining: 0, credits: 1 }), { kind: 'complete', available: true, label: '1 crédito por análise · Saldo: 1 crédito' });
  assert.equal(getScanOffer({ ...access, freeRemaining: 0 }).available, false);
});

function setup(overrides: { getAccess?: () => Promise<HealthAccess>; listLatest?: () => Promise<Record<string, HealthAnalysis>> } = {}) {
  const data = new Map<string, string>();
  const store = createHealthStore({
    storage: { getItem: async (key) => data.get(key) ?? null, setItem: async (key, value) => { data.set(key, value); }, removeItem: async (key) => { data.delete(key); } },
    getAccess: async () => access, listLatest: async () => ({ p: analysis(1) }), ...overrides,
  });
  return { store, data };
}

test('offline start keeps the last answer of the same account only', async () => {
  const online = setup();
  await online.store.load('ana');
  const saved = online.data.get(HEALTH_CACHE_KEY) as string;
  const offline = setup({ getAccess: async () => { throw new PlantHealthError('unavailable'); } });
  offline.data.set(HEALTH_CACHE_KEY, saved);
  await offline.store.load('ana');
  assert.equal(offline.store.getSnapshot().status, 'error');
  assert.equal(offline.store.getSnapshot().latest.p.requestId, 'r');
  await offline.store.load('bia');
  assert.deepEqual(offline.store.getSnapshot().latest, {});
  await offline.store.load(undefined);
  assert.equal(offline.data.has(HEALTH_CACHE_KEY), false);
});

test('a server without the feature turns it off', async () => {
  const { store } = setup({ getAccess: async () => { throw new PlantHealthError('disabled'); } });
  await store.load('ana');
  assert.equal(store.getSnapshot().status, 'off');
  const paused = setup({ getAccess: async () => ({ ...access, enabled: false }) });
  await paused.store.load(undefined);
  assert.equal(paused.store.getSnapshot().status, 'off');
});

test('a slow answer from the previous account is ignored', async () => {
  let release = () => {};
  const slow = new Promise<void>((resolve) => { release = resolve; });
  let calls = 0;
  const { store } = setup({ listLatest: async () => { if (++calls === 1) { await slow; return { p: analysis(1, 'ana') }; } return { p: analysis(1, 'bia') }; } });
  const first = store.load('ana');
  while (!calls) await new Promise((resolve) => setImmediate(resolve));
  await store.load('bia');
  release();
  await first;
  assert.equal(store.getSnapshot().latest.p.requestId, 'bia');
  store.record('ana', 'p', analysis(0, 'late'));
  assert.equal(store.getSnapshot().latest.p.requestId, 'bia');
});
