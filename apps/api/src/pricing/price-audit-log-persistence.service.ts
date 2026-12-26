import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PriceAuditLogEntry {
  id: string;
  planPriceId: string;
  action: string;
  actorId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: Date;
}

@Injectable()
export class PriceAuditLogPersistenceService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: {
    planPriceId: string;
    action: string;
    actorId: string;
    oldValues?: Record<string, unknown> | null;
    newValues?: Record<string, unknown> | null;
  }): Promise<PriceAuditLogEntry> {
    const entry = await this.prisma.priceAuditLogEntry.create({
      data: {
        planPriceId: input.planPriceId,
        action: input.action,
        actorId: input.actorId,
        oldValues: (input.oldValues ?? {}) as any,
        newValues: (input.newValues ?? {}) as any,
      },
    });
    return {
      id: entry.id,
      planPriceId: entry.planPriceId,
      action: entry.action,
      actorId: entry.actorId,
      oldValues: entry.oldValues as Record<string, unknown> | null,
      newValues: entry.newValues as Record<string, unknown> | null,
      createdAt: entry.createdAt,
    };
  }

  async listForPlanPrice(planPriceId: string): Promise<PriceAuditLogEntry[]> {
    const entries = await this.prisma.priceAuditLogEntry.findMany({
      where: { planPriceId },
      orderBy: { createdAt: 'desc' },
    });
    return entries.map((e: any) => ({
      id: e.id,
      planPriceId: e.planPriceId,
      action: e.action,
      actorId: e.actorId,
      oldValues: e.oldValues as Record<string, unknown> | null,
      newValues: e.newValues as Record<string, unknown> | null,
      createdAt: e.createdAt,
    }));
  }

  async listAll(): Promise<PriceAuditLogEntry[]> {
    const entries = await this.prisma.priceAuditLogEntry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    return entries.map((e: any) => ({
      id: e.id,
      planPriceId: e.planPriceId,
      action: e.action,
      actorId: e.actorId,
      oldValues: e.oldValues as Record<string, unknown> | null,
      newValues: e.newValues as Record<string, unknown> | null,
      createdAt: e.createdAt,
    }));
  }

  async count(): Promise<number> {
    return this.prisma.priceAuditLogEntry.count();
  }
}
