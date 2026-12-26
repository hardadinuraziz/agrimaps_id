import { openDatabase, querySql, mutateSql } from './database';
import type { SyncMetadata, SyncStatus } from '../types/offline';

const META_KEYS = {
  LAST_SYNC_AT: 'last_sync_at',
  PENDING_COUNT: 'pending_count',
  SYNC_STATUS: 'sync_status',
  LAST_ERROR: 'last_error',
} as const;

const DEFAULT_META: SyncMetadata = {
  lastSyncAt: null,
  pendingCount: 0,
  status: 'idle',
  lastError: null,
};

async function getMeta(database: any, key: string): Promise<string | null> {
  const rows = await querySql(
    database,
    "SELECT value FROM sync_metadata WHERE key = ?",
    [key],
  );
  return rows.length > 0 ? (rows[0].value as string) : null;
}

async function setMeta(
  database: any,
  key: string,
  value: string,
): Promise<void> {
  const existing = await getMeta(database, key);
  if (existing === null) {
    await mutateSql(
      database,
      "INSERT INTO sync_metadata (key, value, updated_at) VALUES (?, ?, ?)",
      [key, value, Date.now()],
    );
  } else {
    await mutateSql(
      database,
      "UPDATE sync_metadata SET value = ?, updated_at = ? WHERE key = ?",
      [value, Date.now(), key],
    );
  }
}

/**
 * Reads the full sync metadata snapshot.
 */
export async function getSyncMetadata(): Promise<SyncMetadata> {
  const database = await openDatabase();
  const lastSyncAtRaw = await getMeta(database, META_KEYS.LAST_SYNC_AT);
  const pendingCountRaw = await getMeta(database, META_KEYS.PENDING_COUNT);
  const statusRaw = await getMeta(database, META_KEYS.SYNC_STATUS);
  const lastErrorRaw = await getMeta(database, META_KEYS.LAST_ERROR);

  return {
    lastSyncAt: lastSyncAtRaw ? Number(lastSyncAtRaw) : null,
    pendingCount: pendingCountRaw ? Number(pendingCountRaw) : 0,
    status: (statusRaw as SyncStatus) ?? 'idle',
    lastError: lastErrorRaw ?? null,
  };
}

/**
 * Updates a single metadata field.
 */
export async function setSyncStatus(
  key: keyof SyncMetadata,
  value: string | number | null,
): Promise<void> {
  const database = await openDatabase();
  const strValue = value === null ? null : String(value);
  await setMeta(database, key, strValue ?? '');
}

/**
 * Sets multiple metadata fields atomically.
 */
export async function updateSyncMetadata(
  partial: Partial<SyncMetadata>,
): Promise<void> {
  const database = await openDatabase();
  await database.transaction(async (tx: any) => {
    if (partial.lastSyncAt !== undefined) {
      await setMeta(database, META_KEYS.LAST_SYNC_AT, String(partial.lastSyncAt));
    }
    if (partial.pendingCount !== undefined) {
      await setMeta(database, META_KEYS.PENDING_COUNT, String(partial.pendingCount));
    }
    if (partial.status !== undefined) {
      await setMeta(database, META_KEYS.SYNC_STATUS, partial.status);
    }
    if (partial.lastError !== undefined) {
      await setMeta(database, META_KEYS.LAST_ERROR, partial.lastError ?? '');
    }
  });
}

/**
 * Resets metadata to defaults.
 */
export async function resetSyncMetadata(): Promise<void> {
  const database = await openDatabase();
  await setMeta(database, META_KEYS.LAST_SYNC_AT, '');
  await setMeta(database, META_KEYS.PENDING_COUNT, '0');
  await setMeta(database, META_KEYS.SYNC_STATUS, 'idle');
  await setMeta(database, META_KEYS.LAST_ERROR, '');
}
