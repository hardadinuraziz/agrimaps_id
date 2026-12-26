import { useState, useEffect, useCallback } from 'react';
import { getSyncMetadata, updateSyncMetadata } from '../services/syncStore';
import { flushPendingOperations } from '../services/syncEngine';
import type { SyncMetadata } from '../types/offline';

export function useSyncStatus() {
  const [metadata, setMetadata] = useState<SyncMetadata>({
    lastSyncAt: null,
    pendingCount: 0,
    status: 'idle',
    lastError: null,
  });

  useEffect(() => {
    let mounted = true;
    getSyncMetadata().then((m) => {
      if (mounted) setMetadata(m);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const sync = useCallback(async () => {
    await updateSyncMetadata({ status: 'syncing' });
    const { API_BASE, apiClient } = await import('../services/api');
    const result = await flushPendingOperations(globalThis.fetch, API_BASE);
    const updated = await getSyncMetadata();
    if (mounted) setMetadata(updated);
    return result;
  }, []);

  const refreshMetadata = useCallback(async () => {
    const m = await getSyncMetadata();
    setMetadata(m);
  }, []);

  return {
    ...metadata,
    sync,
    refreshMetadata,
    isSyncing: metadata.status === 'syncing',
    hasPending: metadata.pendingCount > 0,
    hasError: metadata.status === 'error',
  };
}

let mounted = true;
