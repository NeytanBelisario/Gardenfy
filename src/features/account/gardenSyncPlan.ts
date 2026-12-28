export type SyncCursor = { revision: string; fingerprint: string; updatedAt: string };

export function gardenSyncPlan(cursor: SyncCursor | null, fingerprint: string, gardenCount: number, remoteRevision: string | null) {
  if (!remoteRevision) return !gardenCount && !cursor ? 'idle' : 'upload';
  if (!cursor) return gardenCount ? 'initial-merge' : 'download';
  const localChanged = cursor.fingerprint !== fingerprint;
  const remoteChanged = cursor.revision !== remoteRevision;
  if (localChanged && remoteChanged) return 'conflict';
  if (localChanged) return 'upload';
  return remoteChanged ? 'download' : 'idle';
}
