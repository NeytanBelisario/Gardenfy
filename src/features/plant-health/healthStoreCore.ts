import { isHealthAnalysis, PlantHealthError } from './healthService';
import type { HealthAccess, HealthAnalysis } from './types';

export const HEALTH_CACHE_KEY = 'gardenfy.health.v1';

export type HealthState = {
  userId?: string;
  /** `off`: not published or switched off. `error`: could not check; `access` and `latest` may be from the last visit. */
  status: 'loading' | 'ready' | 'off' | 'error';
  access?: HealthAccess;
  /** Most recent analysis by plant id. */
  latest: Record<string, HealthAnalysis>;
};

type Deps = {
  storage: { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<unknown>; removeItem(key: string): Promise<unknown> };
  getAccess: () => Promise<HealthAccess>;
  listLatest: () => Promise<Record<string, HealthAnalysis>>;
};

/** The server owns the analyses; the device keeps the last answer so the screens work offline. */
export function createHealthStore({ storage, getAccess, listLatest }: Deps) {
  let state: HealthState = { status: 'loading', latest: {} };
  let generation = 0;
  const listeners = new Set<() => void>();

  function publish(next: HealthState) {
    state = next;
    listeners.forEach((listener) => listener());
  }
  function save() {
    if (!state.userId) return;
    const { userId, access, latest } = state;
    storage.setItem(HEALTH_CACHE_KEY, JSON.stringify({ userId, access, latest })).catch(() => undefined);
  }
  async function readCache(userId: string) {
    try {
      const data = JSON.parse(await storage.getItem(HEALTH_CACHE_KEY) ?? 'null');
      if (data?.userId !== userId) return undefined;
      const latest = Object.fromEntries(Object.entries(data.latest ?? {}).filter((entry): entry is [string, HealthAnalysis] => isHealthAnalysis(entry[1])));
      return { access: data.access as HealthAccess | undefined, latest };
    } catch { return undefined; }
  }
  async function refresh() {
    const current = ++generation;
    const { userId } = state;
    try {
      const [access, latest] = await Promise.all([getAccess(), userId ? listLatest() : {}]);
      if (current !== generation) return;
      publish({ userId, status: access.enabled ? 'ready' : 'off', access, latest });
      save();
    } catch (error) {
      if (current !== generation) return;
      const off = error instanceof PlantHealthError && (error.code === 'disabled' || error.code === 'configuration');
      publish({ ...state, status: off ? 'off' : 'error' });
    }
  }

  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    refresh,
    /** Switches account; without one, only checks if the feature is on. */
    async load(userId?: string) {
      const current = ++generation;
      publish({ userId, status: 'loading', latest: {} });
      if (userId) {
        const cached = await readCache(userId);
        if (current !== generation) return;
        if (cached) publish({ ...state, ...cached });
      } else await storage.removeItem(HEALTH_CACHE_KEY).catch(() => undefined);
      if (current === generation) await refresh();
    },
    /** Shows a new analysis right away, even if the refresh that follows fails. */
    record(userId: string, plantId: string, analysis: HealthAnalysis) {
      if (state.userId !== userId) return;
      publish({ ...state, latest: { ...state.latest, [plantId]: analysis } });
      save();
    },
  };
}
