import { getDb } from './database';

export type OutboxOperation = {
  operation_id: string;
  entity_type: string;
  entity_id: string;
  organization_id: string;
  operation_type: 'CREATE' | 'UPDATE' | 'DELETE';
  payload: string;
  base_version?: number;
  created_at: string;
  retry_count: number;
  status: 'PENDING' | 'SYNCING' | 'SYNCED' | 'FAILED' | 'CONFLICT';
};

export async function enqueueOperation(op: Omit<OutboxOperation, 'retry_count' | 'status'>): Promise<void> {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        `INSERT INTO outbox (operation_id, entity_type, entity_id, organization_id, operation_type, payload, base_version, created_at, retry_count, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'PENDING')`,
        [op.operation_id, op.entity_type, op.entity_id, op.organization_id, op.operation_type, op.payload, op.base_version ?? null, op.created_at],
        () => resolve(),
        (_, err) => { reject(err); return false; }
      );
    });
  });
}

export async function getPendingOperations(): Promise<OutboxOperation[]> {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        `SELECT * FROM outbox WHERE status = 'PENDING' ORDER BY created_at ASC`,
        [],
        (_, result) => {
          const ops: OutboxOperation[] = [];
          for (let i = 0; i < result.rows.length; i++) {
            ops.push(result.rows.item(i) as OutboxOperation);
          }
          resolve(ops);
        },
        (_, err) => { reject(err); return false; }
      );
    });
  });
}
