import React, { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { AppState, Platform } from 'react-native';
import { accountClient } from './auth';
import { useAccount } from './AccountProvider';
import { gardenSyncPlan, type SyncCursor } from './gardenSyncPlan';
import { makeGardenBackup, readGardenBackup } from '../gardens/backup';
import { readBackupPhoto, saveBackupPhoto } from '../gardens/photoStorage';
import { serializeGardens } from '../gardens/persistence';
import { accountGardenStorageKey, gardenSyncCursorKey as cursorKey, getActiveGardenWorkspace, subscribeGardens } from '../gardens/store';

type Choice = 'local' | 'cloud';
type SyncState = { status: 'waiting' | 'syncing' | 'synced' | 'offline' | 'conflict'; detail?: string; updatedAt?: string };
type Remote = { revision: string; updated_at: string };
const initial: SyncState = { status: 'waiting' };
const SyncContext = createContext<{ state: SyncState; resolve: (choice: Choice) => void }>({ state: initial, resolve: () => undefined });

async function readCursor(userId: string): Promise<SyncCursor | null> {
  const raw = await AsyncStorage.getItem(cursorKey(userId));
  if (!raw) return null;
  const value = JSON.parse(raw) as Partial<SyncCursor> | null;
  if (value && typeof value.revision === 'string' && typeof value.fingerprint === 'string' && typeof value.updatedAt === 'string') {
    return { revision: value.revision, fingerprint: value.fingerprint, updatedAt: value.updatedAt };
  }
  return null;
}

const fingerprint = (gardens: Parameters<typeof serializeGardens>[0]) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, serializeGardens(gardens));

function orderedJson(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(orderedJson).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.entries(value).sort(([x], [y]) => x.localeCompare(y))
    .map(([key, item]) => JSON.stringify(key) + ':' + orderedJson(item)).join(',') + '}';
  return JSON.stringify(value);
}

export function GardenCloudSync({ children }: { children: ReactNode }) {
  const { session } = useAccount();
  const userId = session?.user.id;
  const [sync, setSync] = useState<{ owner: string; state: SyncState }>();
  const resolution = useRef<(choice: Choice) => void>(() => undefined);

  useEffect(() => {
    const client = accountClient;
    if (!client || !userId) return;
    let stopped = false;
    let running = false;
    let requested = false;
    let pendingChoice: Choice | undefined;
    let changedInAnotherTab = false;
    let conflict: { fingerprint: string; revision: string } | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = (state: SyncState) => { if (!stopped) setSync({ owner: userId, state }); };
    const schedule = (delay = 900) => {
      if (stopped) return;
      if (running) { requested = true; return; }
      clearTimeout(timer);
      timer = setTimeout(() => {
        const choice = pendingChoice;
        pendingChoice = undefined;
        void run(choice);
      }, delay);
    };
    const checkAccount = async () => {
      const { data, error } = await client.auth.getSession();
      if (changedInAnotherTab) throw new Error('Seus jardins mudaram em outra aba. Reabra esta aba para continuar sincronizando.');
      if (stopped || error || data.session?.user.id !== userId || !getActiveGardenWorkspace(userId)) {
        throw new Error('A sessão mudou antes de concluir a sincronização.');
      }
    };

    const run = async (choice?: Choice) => {
      if (running || stopped || changedInAnotherTab || AppState.currentState === 'background') return;
      const store = getActiveGardenWorkspace(userId);
      const snapshot = store?.getSnapshot();
      if (!store || snapshot?.status !== 'ready') return;
      running = true;
      const gardens = snapshot.gardens;
      try {
        const cursor = await readCursor(userId);
        const localFingerprint = await fingerprint(gardens);
        const { data: remote, error } = await client.from('garden_backups').select('revision,updated_at')
          .eq('user_id', userId).maybeSingle<Remote>();
        if (error) throw new Error('Não foi possível consultar a cópia da conta.');
        await checkAccount();
        if (choice && (!conflict || remote?.revision !== conflict.revision || localFingerprint !== conflict.fingerprint)) {
          requested = true;
          return;
        }
        const plan = choice ? choice === 'cloud' ? 'download' : 'upload'
          : gardenSyncPlan(cursor, localFingerprint, gardens.length, remote?.revision ?? null);
        if (plan === 'idle') {
          show({ status: 'synced', updatedAt: remote?.updated_at });
          return;
        }
        show({ status: 'syncing' });
        let toUpload = gardens;
        if (remote && (plan === 'download' || plan === 'initial-merge' || plan === 'conflict')) {
          const alreadyChecked = conflict?.revision === remote.revision && conflict.fingerprint === localFingerprint;
          if (!choice && alreadyChecked) {
            show({ status: 'conflict', detail: 'Há alterações diferentes neste aparelho e na conta.' });
            return;
          }
          const { data: record, error: downloadError } = await client.from('garden_backups').select('payload')
            .eq('user_id', userId).eq('revision', remote.revision).maybeSingle<{ payload: unknown }>();
          if (downloadError || !record) throw new Error('Não foi possível baixar a cópia atual da conta.');
          if (plan === 'conflict' || plan === 'initial-merge') {
            const remoteGardens = readGardenBackup(record.payload).gardens;
            const localIds = new Set(gardens.map(garden => garden.id));
            if (plan === 'conflict' || remoteGardens.some(garden => localIds.has(garden.id))) {
              const localPayload = await makeGardenBackup(gardens, readBackupPhoto);
              if (orderedJson(localPayload) === orderedJson(record.payload)) {
                await AsyncStorage.setItem(cursorKey(userId), JSON.stringify({
                  revision: remote.revision, updatedAt: remote.updated_at, fingerprint: localFingerprint,
                } satisfies SyncCursor));
                show({ status: 'synced', updatedAt: remote.updated_at });
                return;
              }
              conflict = { revision: remote.revision, fingerprint: localFingerprint };
              show({ status: 'conflict', detail: 'Há alterações diferentes neste aparelho e na conta.' });
              return;
            }
          }
          if (store.getSnapshot().gardens !== gardens) { requested = true; return; }
          await store.restoreBackup(record.payload, saveBackupPhoto, checkAccount, {
            expected: gardens, keepLocal: plan === 'initial-merge', onApplied: next => { toUpload = next; },
          });
          if (plan === 'download') {
            await AsyncStorage.setItem(cursorKey(userId), JSON.stringify({
              revision: remote.revision, updatedAt: remote.updated_at, fingerprint: await fingerprint(toUpload),
            } satisfies SyncCursor));
            show({ status: 'synced', updatedAt: remote.updated_at });
            return;
          }
        } else if (plan === 'download') {
          throw new Error('A conta ainda não tem uma cópia para restaurar.');
        }

        const payload = await makeGardenBackup(toUpload, readBackupPhoto);
        if (store.getSnapshot().gardens !== toUpload) { requested = true; return; }
        await checkAccount();
        const { data: revision, error: uploadError } = await client.rpc('save_garden_backup', {
          expected_user_id: userId, expected_revision: remote?.revision ?? null, backup_payload: payload,
        });
        if (uploadError?.code === '40001') { requested = true; return; }
        if (uploadError?.code === '23514') throw new Error('O acervo ultrapassou o limite atual da nuvem. Os dados continuam no aparelho.');
        if (uploadError || typeof revision !== 'string') throw new Error('As mudanças foram salvas neste aparelho. O envio será tentado novamente.');
        const updatedAt = new Date().toISOString();
        await AsyncStorage.setItem(cursorKey(userId), JSON.stringify({
          revision, updatedAt, fingerprint: await fingerprint(toUpload),
        } satisfies SyncCursor));
        show({ status: 'synced', updatedAt });
      } catch (error) {
        show({ status: 'offline', detail: error instanceof Error ? error.message : 'A sincronização está indisponível no momento.' });
      } finally {
        running = false;
        if (requested) { requested = false; schedule(); }
      }
    };

    resolution.current = choice => { pendingChoice = choice; schedule(0); };
    const unsubscribe = subscribeGardens(() => schedule());
    const appState = AppState.addEventListener('change', state => { if (state === 'active') schedule(0); });
    const online = () => schedule(0);
    const storageChanged = (event: StorageEvent) => {
      if (event.key !== accountGardenStorageKey(userId)) return;
      changedInAnotherTab = true;
      show({ status: 'offline', detail: 'Seus jardins mudaram em outra aba. Reabra esta aba para continuar sincronizando.' });
    };
    if (Platform.OS === 'web') {
      window.addEventListener('online', online);
      window.addEventListener('storage', storageChanged);
    }
    const interval = setInterval(() => schedule(0), 30_000);
    schedule(0);
    return () => {
      stopped = true;
      resolution.current = () => undefined;
      clearTimeout(timer);
      clearInterval(interval);
      unsubscribe();
      appState.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('online', online);
        window.removeEventListener('storage', storageChanged);
      }
    };
  }, [userId]);

  return <SyncContext.Provider value={{
    state: sync?.owner === userId ? sync?.state ?? initial : initial,
    resolve: choice => resolution.current(choice),
  }}>{children}</SyncContext.Provider>;
}

export const useGardenCloudSync = () => useContext(SyncContext);
