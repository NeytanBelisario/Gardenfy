import { useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { getHealthAccess, listLatestHealth } from './index';
import { createHealthStore } from './healthStoreCore';

const store = createHealthStore({ storage: AsyncStorage, getAccess: getHealthAccess, listLatest: listLatestHealth });

export const refreshHealth = store.refresh;
export const recordHealth = store.record;

export function useHealth() {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  // Without access there is nothing to offer: still loading, switched off or never reached.
  return { ...state, visible: state.status !== 'off' && !!state.access?.enabled, signedIn: !!state.userId };
}

/** Follows the account and checks the limits again when the app comes back. */
export function HealthSync() {
  const { session, loading } = useAccount();
  const userId = session?.user.id;
  useEffect(() => { if (!loading) void store.load(userId); }, [loading, userId]);
  useEffect(() => {
    if (loading) return;
    const subscription = AppState.addEventListener('change', (next) => { if (next === 'active') void store.refresh(); });
    return () => subscription.remove();
  }, [loading]);
  return null;
}
