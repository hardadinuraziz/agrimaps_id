import { getPendingOperations } from '../db/outbox';
import { apiClient } from '../services/api';

export async function syncPendingOperations(): Promise<{ synced: number; failed: number; conflicts: number }> {
  const ops = await getPendingOperations();
  let synced = 0;
  let failed = 0;
  let conflicts = 0;

  for (const op of ops) {
    try {
      const payload = JSON.parse(op.payload);
      await apiClient.post('/sync/operation', {
        operationId: op.operation_id,
        entityType: op.entity_type,
        entityId: op.entity_id,
        organizationId: op.organization_id,
        operationType: op.operation_type,
        payload,
        baseVersion: op.base_version,
      });
      synced++;
    } catch (e: any) {
      if (e?.status === 409) {
        conflicts++;
      } else {
        failed++;
      }
    }
  }

  return { synced, failed, conflicts };
}
