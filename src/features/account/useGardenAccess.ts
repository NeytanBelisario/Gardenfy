import { useEffect, useState } from 'react';
import { useAccount } from './AccountProvider';
import { accountClient } from './auth';
import { noGardenAccess as noAccess, parseGardenAccess, type GardenAccess } from './gardenAccess';

export function useGardenAccess() {
  const { session, loading } = useAccount();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ userId?: string; status: 'loading' | 'ready' | 'unavailable'; access: GardenAccess }>({ status: 'loading', access: noAccess });
  useEffect(() => {
    if (!session || !accountClient) return;
    const controller = new AbortController();
    setState({ userId: session.user.id, status: 'loading', access: noAccess });
    void Promise.resolve(accountClient.rpc('get_garden_access').abortSignal(controller.signal)).then(({ data, error }) => {
      if (error) throw error;
      const access = parseGardenAccess(data);
      if (!controller.signal.aborted) setState({ userId: session.user.id, status: 'ready', access });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ userId: session.user.id, status: 'unavailable', access: noAccess });
    });
    return () => controller.abort();
  }, [session, revision]);
  if (!session) return { ...noAccess, status: loading ? 'loading' as const : 'guest' as const, refresh: () => setRevision(value => value + 1) };
  return { ...(state.userId === session.user.id ? state.access : noAccess), status: state.userId === session.user.id ? state.status : 'loading' as const, refresh: () => setRevision(value => value + 1) };
}
