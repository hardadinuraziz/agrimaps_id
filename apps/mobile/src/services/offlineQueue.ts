import { enqueueOperation, flushPendingOperations, countPendingOperations, clearAllOperations } from './syncEngine';

const QUEUE_KEY = '@agrimap/offline_queue';

export type PendingOperation = {
  id: string;
  method: 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: any;
  queuedAt: number;
  retries: number;
};

/**
 * Backward-compatible offline queue wrapper.
 *
 * Delegates to the new SQLite-based syncEngine while preserving the
 * existing interface used by screens and tests.
 */
class OfflineQueue {
  private flushPromise: Promise<void> | null = null;

  async enqueue(
    method: PendingOperation['method'],
    path: string,
    body?: any,
  ): Promise<string> {
    return enqueueOperation(method, path, body);
  }

  async read(): Promise<PendingOperation[]> {
    // Read from the new sync engine's pending operations
    const ops = await (async () => {
      const { readPendingOperations } = await import('./syncEngine');
      return readPendingOperations();
    })();
    return ops.map((op) => ({
      id: op.id,
      method: op.method as PendingOperation['method'],
      path: op.path,
      body: op.body ? JSON.parse(op.body) : undefined,
      queuedAt: op.queuedAt,
      retries: op.retries,
    }));
  }

  async count(): Promise<number> {
    return countPendingOperations();
  }

  async flush(): Promise<void> {
    if (this.flushPromise) return this.flushPromise;
    this.flushPromise = this.doFlush();
    try {
      await this.flushPromise;
    } finally {
      this.flushPromise = null;
    }
  }

  private async doFlush(): Promise<void> {
    const fetchFn: typeof fetch = globalThis.fetch.bind(globalThis);
    const { API_BASE } = await import('./api');
    await flushPendingOperations(fetchFn, API_BASE);
  }

  async clear(): Promise<void> {
    await clearAllOperations();
  }
}

export default new OfflineQueue();
