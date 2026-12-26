import AsyncStorage from '@react-native-async-storage/async-storage';
import Keychain from 'react-native-keychain';
import { openDatabase, querySql, mutateSql } from './database';
import { getSyncMetadata, updateSyncMetadata } from './syncStore';
import { conflictRepository } from './repositories';
import type { SyncOperation, SyncStatus } from '../types/offline';

const TOKEN_KEY = '@agrimap/auth_token';
const ORG_KEY = '@agrimap/org_id';
const USER_KEY = '@agrimap/user';

const MAX_RETRIES = 5;
const BASE_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Calculates the next retry timestamp using exponential backoff with jitter.
 * backoff = min(base * 2^retries + jitter, max)
 */
export function calculateNextRetry(retries: number): number {
  const backoff = Math.min(
    BASE_BACKOFF_MS * Math.pow(2, retries),
    MAX_BACKOFF_MS,
  );
  const jitter = Math.floor(Math.random() * 1000); // 0-1s jitter
  return Date.now() + backoff + jitter;
}

/**
 * Secure token storage via Keychain (replaces AsyncStorage for secrets).
 */
export async function setSecureToken(token: string): Promise<void> {
  await Keychain.setGenericPassword(TOKEN_KEY, token, {
    service: 'AgrimapAI',
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function getSecureToken(): Promise<string | null> {
  const creds = await Keychain.getGenericPassword({
    service: 'AgrimapAI',
  });
  return creds ? creds.password : null;
}

export async function deleteSecureToken(): Promise<void> {
  await Keychain.resetGenericPassword({ service: 'AgrimapAI' });
}

/**
 * Organization and user context (non-secret, remains in AsyncStorage).
 */
export async function setOrgId(orgId: string): Promise<void> {
  await AsyncStorage.setItem(ORG_KEY, orgId);
}

export async function getOrgId(): Promise<string | null> {
  return AsyncStorage.getItem(ORG_KEY);
}

export async function setUserContext(user: unknown): Promise<void> {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function getUserContext(): Promise<unknown | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function clearUserContext(): Promise<void> {
  await AsyncStorage.removeItem(USER_KEY);
}

/**
 * Reads all pending operations from SQLite, ordered by queuedAt.
 */
export async function readPendingOperations(): Promise<SyncOperation[]> {
  const database = await openDatabase();
  const rows = await querySql(
    database,
    `SELECT id, method, path, body, queued_at, retries, next_retry_at, dedup_key
     FROM pending_operations
     WHERE next_retry_at <= ?
     ORDER BY queued_at ASC`,
    [Date.now()],
  );
  return rows.map((row) => ({
    id: row.id as string,
    method: row.method as SyncOperation['method'],
    path: row.path as string,
    body: (row.body as string | null) ?? undefined,
    queuedAt: Number(row.queued_at),
    retries: Number(row.retries),
    nextRetryAt: Number(row.next_retry_at),
    dedupKey: row.dedup_key as string,
  }));
}

/**
 * Counts all pending operations.
 */
export async function countPendingOperations(): Promise<number> {
  const database = await openDatabase();
  const rows = await querySql(
    database,
    'SELECT COUNT(*) AS cnt FROM pending_operations',
  );
  return Number(rows[0].cnt);
}

/**
 * Enqueues a new pending operation with deduplication.
 * Returns the operation ID. If the same dedupKey already exists and is pending,
 * returns the existing operation's ID without creating a duplicate.
 */
export async function enqueueOperation(
  method: SyncOperation['method'],
  path: string,
  body?: unknown,
  dedupKey?: string,
): Promise<string> {
  const database = await openDatabase();
  const key = dedupKey ?? `${method}:${path}:${JSON.stringify(body ?? {})}`;

  // Check for existing pending operation with same dedup key
  const existing = await querySql(
    database,
    'SELECT id FROM pending_operations WHERE dedup_key = ?',
    [key],
  );
  if (existing.length > 0) {
    return existing[0].id as string;
  }

  const id = `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  await mutateSql(
    database,
    `INSERT INTO pending_operations
       (id, method, path, body, queued_at, retries, next_retry_at, dedup_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      method,
      path,
      body ? JSON.stringify(body) : null,
      now,
      0,
      now,
      key,
    ],
  );

  // Update pending count
  const count = await countPendingOperations();
  await updateSyncMetadata({ pendingCount: count });

  return id;
}

/**
 * Removes a successfully completed operation from the queue.
 */
export async function removeOperation(id: string): Promise<void> {
  const database = await openDatabase();
  await mutateSql(database, 'DELETE FROM pending_operations WHERE id = ?', [
    id,
  ]);
  const count = await countPendingOperations();
  await updateSyncMetadata({ pendingCount: count });
}

/**
 * Increments retry count and reschedules with exponential backoff.
 * Returns false if max retries exceeded (operation stays in queue with error status).
 */
export async function retryOperation(
  id: string,
  maxRetries: number = MAX_RETRIES,
): Promise<boolean> {
  const database = await openDatabase();
  const rows = await querySql(
    database,
    'SELECT retries FROM pending_operations WHERE id = ?',
    [id],
  );
  if (rows.length === 0) return false;

  const currentRetries = Number(rows[0].retries);
  const nextRetries = currentRetries + 1;

  if (nextRetries >= maxRetries) {
    // Mark as permanently failed but keep in queue for manual retry
    await mutateSql(
      database,
      'UPDATE pending_operations SET retries = ?, next_retry_at = ? WHERE id = ?',
      [nextRetries, Date.now() + MAX_BACKOFF_MS, id],
    );
    return false;
  }

  await mutateSql(
    database,
    'UPDATE pending_operations SET retries = ?, next_retry_at = ? WHERE id = ?',
    [nextRetries, calculateNextRetry(nextRetries), id],
  );
  return true;
}

/**
 * Flushes all due pending operations against the API.
 * Implements exponential backoff, dedup, and safe duplicate handling.
 * Server is source of truth: 401/403 aborts sync, 409 marks conflict.
 */
export async function flushPendingOperations(
  fetchFn: typeof fetch,
  apiBase: string,
): Promise<{ processed: number; failed: number; conflicts: number }> {
  let processed = 0;
  let failed = 0;
  let conflicts = 0;

  const database = await openDatabase();
  await updateSyncMetadata({ status: 'syncing', lastError: null });

  const operations = await readPendingOperations();
  if (operations.length === 0) {
    await updateSyncMetadata({ status: 'idle', lastSyncAt: Date.now() });
    return { processed: 0, failed: 0, conflicts: 0 };
  }

  for (const op of operations) {
    try {
      const response = await fetchFn(`${apiBase}${op.path}`, {
        method: op.method,
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': op.dedupKey,
          ...(await getAuthHeaders()),
        },
        body: op.body,
      });

      if (response.status === 401 || response.status === 403) {
        await updateSyncMetadata({
          status: 'error',
          lastError: `Authentication failed (${response.status})`,
        });
        break;
      }

      if (response.status === 409) {
        // Conflict: server is authoritative. Store for manual resolution.
        const serverBody = await response.json().catch(() => ({}));
        await conflictRepository.create({
          operationId: op.id,
          entityType: 'unknown',
          entityId: op.id,
          localData: op.body ?? '{}',
          serverData: JSON.stringify(serverBody),
          organizationId: await getOrgId() ?? '',
        });
        conflicts += 1;
        continue;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      await removeOperation(op.id);
      processed += 1;
    } catch (err) {
      const canRetry = await retryOperation(op.id);
      if (!canRetry) {
        failed += 1;
      }
    }
  }

  const count = await countPendingOperations();
  const hasRemaining = count > 0;
  await updateSyncMetadata({
    status: hasRemaining ? 'error' : 'idle',
    lastSyncAt: Date.now(),
    pendingCount: count,
  });

  return { processed, failed, conflicts };
}

/**
 * Builds authorization headers from secure token storage.
 */
async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getSecureToken();
  const orgId = await getOrgId();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (orgId) headers['X-Organization-Id'] = orgId;
  return headers;
}

/**
 * Clears all pending operations (e.g. on logout).
 */
export async function clearAllOperations(): Promise<void> {
  const database = await openDatabase();
  await mutateSql(database, 'DELETE FROM pending_operations', []);
  await updateSyncMetadata({ pendingCount: 0, status: 'idle' });
  await deleteSecureToken();
  await clearUserContext();
  await AsyncStorage.removeItem(ORG_KEY);
}
