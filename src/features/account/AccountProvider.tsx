import type { Session } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { accountClient } from './auth';

const AccountContext = createContext<{ session: Session | null; loading: boolean }>({ session: null, loading: false });

export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({ session: null, loading: Boolean(accountClient) });

  useEffect(() => {
    if (!accountClient) return;
    const { auth } = accountClient;
    const { data: { subscription } } = auth.onAuthStateChange((_event, session) => {
      setState({ session, loading: false });
    });
    const appState = Platform.OS === 'web' ? undefined : AppState.addEventListener('change', (next) => {
      if (next === 'active') void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    });
    return () => {
      subscription.unsubscribe();
      appState?.remove();
    };
  }, []);

  return <AccountContext.Provider value={state}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  return useContext(AccountContext);
}
