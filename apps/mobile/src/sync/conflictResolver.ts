function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export type ConflictRecord = {
  conflict_id: string;
  operation_id: string;
  entity_type: string;
  entity_id: string;
  local_payload: string;
  server_payload: string;
  detected_at: string;
  resolved: boolean;
  resolution?: 'LOCAL' | 'SERVER' | 'MERGED';
};

export function createConflictRecord(
  operationId: string,
  entityType: string,
  entityId: string,
  localPayload: string,
  serverPayload: string
): ConflictRecord {
  return {
    conflict_id: generateId(),
    operation_id: operationId,
    entity_type: entityType,
    entity_id: entityId,
    local_payload: localPayload,
    server_payload: serverPayload,
    detected_at: new Date().toISOString(),
    resolved: false,
  };
}

export function resolveConflict(
  record: ConflictRecord,
  resolution: 'LOCAL' | 'SERVER' | 'MERGED',
  mergedPayload?: string
): ConflictRecord {
  return {
    ...record,
    resolved: true,
    resolution,
    ...(mergedPayload ? { local_payload: mergedPayload } : {}),
  };
}
