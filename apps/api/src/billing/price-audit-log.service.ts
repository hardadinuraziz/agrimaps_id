import { Injectable } from '@nestjs/common';

export interface PriceAuditLogEntry {
  id: string;
  planPriceId: string;
  action: 'CREATE' | 'UPDATE' | 'STATUS_CHANGE' | 'PUBLISH' | 'ARCHIVE';
  actorId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: Date;
}

/**
 * PriceAuditLogService records an immutable audit trail for every pricing
 * change (plan, price, feature, add-on).
 *
 * Phase 1 implementation uses an in-memory store. A `price_audit_log`
 * database table is required for production persistence (see migration proposal).
 * No database migrations are executed in this stage.
 */
@Injectable()
export class PriceAuditLogService {
  private readonly logs: PriceAuditLogEntry[] = [];
  private counter = 0;

  record(
    input: {
      planPriceId: string;
      action: PriceAuditLogEntry['action'];
      actorId: string;
      oldValues?: Record<string, unknown> | null;
      newValues?: Record<string, unknown> | null;
    },
  ): PriceAuditLogEntry {
    const entry: PriceAuditLogEntry = {
      id: `audit_${++this.counter}_${Date.now()}`,
      planPriceId: input.planPriceId,
      action: input.action,
      actorId: input.actorId,
      oldValues: input.oldValues ?? null,
      newValues: input.newValues ?? null,
      createdAt: new Date(),
    };
    this.logs.push(entry);
    return entry;
  }

  listForPlanPrice(planPriceId: string): PriceAuditLogEntry[] {
    return this.logs
      .filter((l) => l.planPriceId === planPriceId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  listAll(): PriceAuditLogEntry[] {
    return [...this.logs].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  count(): number {
    return this.logs.length;
  }
}
