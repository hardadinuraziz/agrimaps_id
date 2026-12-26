import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type PaymentInvoice,
  type PaymentTransaction,
  type PaymentProvider,
} from './payment.types.js';

export type PaymentAuditLog = {
  id: string;
  provider: PaymentProvider;
  eventType: string;
  userId: string;
  status: string;
  payload: Record<string, unknown>;
  createdAt: string;
};

export type ListOptions = {
  skip?: number;
  take?: number;
  organizationId?: string;
};

@Injectable()
export class PaymentLedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async recordInvoice(
    input: Omit<PaymentInvoice, 'id' | 'createdAt'>,
    tx?: { invoice: { create: any }; payment: { create: any }; billingAccount: { findFirst: any; create: any } },
  ): Promise<PaymentInvoice> {
    if (tx) {
      const billingAccount = await this.ensureBillingAccount(tx, input.userId, undefined);

      const invoice = await tx.invoice.create({
        data: {
          billingAccountId: billingAccount.id,
          number: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          status: this.mapPaymentStatusToInvoiceStatus(input.status),
          amount: input.amount,
          currency: input.currency,
          totalAmount: input.amount,
          metadata: {
            userId: input.userId,
            plan: input.plan,
            sessionId: input.sessionId,
            provider: input.provider,
          } as Record<string, unknown>,
        },
      });

      await tx.payment.create({
        data: {
          billingAccountId: billingAccount.id,
          provider: input.provider as any,
          amount: input.amount,
          currency: input.currency,
          status: this.mapPaymentStatusToPaymentStatus(input.status),
          metadata: {
            userId: input.userId,
            plan: input.plan,
            sessionId: input.sessionId,
            type: 'checkout',
          } as Record<string, unknown>,
        },
      });

      return {
        id: invoice.id,
        userId: input.userId,
        plan: input.plan,
        sessionId: input.sessionId,
        amount: invoice.amount,
        currency: invoice.currency,
        status: input.status,
        provider: input.provider,
        createdAt: invoice.createdAt.toISOString(),
      };
    }

    return this.prisma.$transaction(async (tx) => {
      const billingAccount = await this.ensureBillingAccount(tx, input.userId, undefined);

      const invoice = await tx.invoice.create({
        data: {
          billingAccountId: billingAccount.id,
          number: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          status: this.mapPaymentStatusToInvoiceStatus(input.status),
          amount: input.amount,
          currency: input.currency,
          totalAmount: input.amount,
          metadata: {
            userId: input.userId,
            plan: input.plan,
            sessionId: input.sessionId,
            provider: input.provider,
          } as Record<string, unknown>,
        },
      });

      await tx.payment.create({
        data: {
          billingAccountId: billingAccount.id,
          provider: input.provider as any,
          amount: input.amount,
          currency: input.currency,
          status: this.mapPaymentStatusToPaymentStatus(input.status),
          metadata: {
            userId: input.userId,
            plan: input.plan,
            sessionId: input.sessionId,
            type: 'checkout',
          } as Record<string, unknown>,
        },
      });

      const inv = await tx.invoice.findUnique({ where: { id: invoice.id } });

      return {
        id: inv!.id,
        userId: input.userId,
        plan: input.plan,
        sessionId: input.sessionId,
        amount: inv!.amount,
        currency: inv!.currency,
        status: input.status,
        provider: input.provider,
        createdAt: inv!.createdAt.toISOString(),
      };
    });
  }

  async recordTransaction(
    input: Omit<PaymentTransaction, 'id' | 'createdAt'>,
    tx?: { payment: { create: any }; billingAccount: { findFirst: any; create: any } },
  ): Promise<PaymentTransaction> {
    if (tx) {
      const billingAccount = await this.ensureBillingAccount(tx, input.userId, undefined);

      const payment = await tx.payment.create({
        data: {
          billingAccountId: billingAccount.id,
          provider: input.provider as any,
          amount: 0,
          currency: (input.metadata as Record<string, unknown> | undefined)?.currency as string ?? 'IDR',
          status: 'PENDING' as any,
          metadata: {
            userId: input.userId,
            plan: input.plan,
            type: input.type,
            ...(input.metadata as Record<string, unknown> | undefined),
          } as Record<string, unknown>,
        },
      });

      return {
        id: payment.id,
        userId: input.userId,
        type: input.type,
        plan: input.plan,
        provider: input.provider,
        status: input.status,
        createdAt: payment.createdAt.toISOString(),
        metadata: input.metadata,
      };
    }

    return this.prisma.$transaction(async (tx) => {
      const billingAccount = await this.ensureBillingAccount(tx, input.userId, undefined);

      const payment = await tx.payment.create({
        data: {
          billingAccountId: billingAccount.id,
          provider: input.provider as any,
          amount: 0,
          currency: (input.metadata as Record<string, unknown> | undefined)?.currency as string ?? 'IDR',
          status: 'PENDING' as any,
          metadata: {
            userId: input.userId,
            plan: input.plan,
            type: input.type,
            ...(input.metadata as Record<string, unknown> | undefined),
          } as Record<string, unknown>,
        },
      });

      return {
        id: payment.id,
        userId: input.userId,
        type: input.type,
        plan: input.plan,
        provider: input.provider,
        status: input.status,
        createdAt: payment.createdAt.toISOString(),
        metadata: input.metadata,
      };
    });
  }

  async recordAuditEvent(
    input: {
      provider: PaymentProvider;
      eventType: string;
      userId: string;
      status: string;
      payload: Record<string, unknown>;
    },
    tx?: { webhookEvent: { create: any } },
  ): Promise<PaymentAuditLog> {
    const prisma = tx ?? this.prisma;
    const event = await prisma.webhookEvent.create({
      data: {
        provider: input.provider as any,
        eventId: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        eventType: input.eventType,
        payload: input.payload as Record<string, unknown>,
        processed: false,
      },
    });

    return {
      id: event.id,
      provider: input.provider,
      eventType: input.eventType,
      userId: input.userId,
      status: input.status,
      payload: input.payload,
      createdAt: event.createdAt.toISOString(),
    };
  }

  async listInvoices(options: ListOptions = {}): Promise<PaymentInvoice[]> {
    const { skip = 0, take = 50, organizationId } = options;
    const invoices = await this.prisma.invoice.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      ...(organizationId ? {
        billingAccount: {
          organizationId,
        },
      } : {}),
    });
    return invoices.map((inv: any) => this.mapInvoiceToPaymentInvoice(inv));
  }

  async countInvoices(options: ListOptions = {}): Promise<number> {
    const { organizationId } = options;
    return this.prisma.invoice.count({
      ...(organizationId ? {
        billingAccount: {
          organizationId,
        },
      } : {}),
    });
  }

  async listTransactions(options: ListOptions = {}): Promise<PaymentTransaction[]> {
    const { skip = 0, take = 50, organizationId } = options;
    const payments = await this.prisma.payment.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      ...(organizationId ? {
        billingAccount: {
          organizationId,
        },
      } : {}),
    });
    return payments.map((p: any) => this.mapPaymentToPaymentTransaction(p));
  }

  async countTransactions(options: ListOptions = {}): Promise<number> {
    const { organizationId } = options;
    return this.prisma.payment.count({
      ...(organizationId ? {
        billingAccount: {
          organizationId,
        },
      } : {}),
    });
  }

  async listAuditEvents(options: ListOptions = {}): Promise<PaymentAuditLog[]> {
    const { skip = 0, take = 50, organizationId } = options;
    const events = await this.prisma.webhookEvent.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      ...(organizationId ? {
        payload: {
          path: ['organizationId'],
          equals: organizationId,
        },
      } : {}),
    });
    return events.map((e: any) => ({
      id: e.id,
      provider: e.provider as PaymentProvider,
      eventType: e.eventType,
      userId: (e.payload as Record<string, unknown> | undefined)?.userId as string ?? 'unknown',
      status: e.processed ? 'processed' : 'pending',
      payload: e.payload as Record<string, unknown>,
      createdAt: e.createdAt.toISOString(),
    }));
  }

  async countAuditEvents(options: ListOptions = {}): Promise<number> {
    const { organizationId } = options;
    return this.prisma.webhookEvent.count({
      ...(organizationId ? {
        payload: {
          path: ['organizationId'],
          equals: organizationId,
        },
      } : {}),
    });
  }

  async findInvoiceBySession(
    sessionId: string,
    tx?: { invoice: { findFirst: any } },
  ): Promise<PaymentInvoice | null> {
    const prisma = tx ?? this.prisma;
    const invoice = await prisma.invoice.findFirst({
      where: {
        metadata: {
          path: ['sessionId'],
          equals: sessionId,
        },
      },
    });
    if (!invoice) return null;
    return this.mapInvoiceToPaymentInvoice(invoice);
  }

  async findWebhookEvent(
    provider: PaymentProvider,
    eventId: string,
    tx?: { webhookEvent: { findFirst: any } },
  ) {
    const prisma = tx ?? this.prisma;
    return prisma.webhookEvent.findFirst({
      where: { provider: provider as any, eventId },
    });
  }

  async createWebhookEvent(input: {
    provider: PaymentProvider;
    eventId: string;
    eventType: string;
    payload: Record<string, unknown>;
  }) {
    return this.prisma.webhookEvent.create({
      data: {
        provider: input.provider as any,
        eventId: input.eventId,
        eventType: input.eventType,
        payload: input.payload as Record<string, unknown>,
        processed: false,
      },
    });
  }

  async markWebhookEventProcessed(
    eventId: string,
    provider?: PaymentProvider,
    tx?: { webhookEvent: { update: any } },
  ) {
    const prisma = tx ?? this.prisma;
    const where = provider
      ? { provider: provider as any, eventId }
      : { eventId };
    return prisma.webhookEvent.update({
      where,
      data: {
        processed: true,
        processedAt: new Date(),
      },
    });
  }

  async markWebhookEventFailed(
    eventId: string,
    failureReason: string,
    provider?: PaymentProvider,
    tx?: { webhookEvent: { update: any } },
  ) {
    const prisma = tx ?? this.prisma;
    const where = provider
      ? { provider: provider as any, eventId }
      : { eventId };
    return prisma.webhookEvent.update({
      where,
      data: {
        processed: false,
        processedAt: new Date(),
        payload: {
          failureReason,
          failedAt: new Date().toISOString(),
        } as Record<string, unknown>,
      },
    });
  }

  async claimWebhookEvent(
    eventId: string,
    provider: PaymentProvider,
    workerId: string,
    leaseMs = 300000,
  ) {
    const now = new Date();
    const staleThreshold = new Date(Date.now() - leaseMs);

    const result = await this.prisma.webhookEvent.updateMany({
      where: {
        provider: provider as any,
        eventId,
        processed: false,
        OR: [
          { processedAt: null },
          { processedAt: { lt: staleThreshold } },
        ],
      },
      data: {
        processedAt: now,
        payload: {
          claimedAt: now.toISOString(),
          claimedBy: workerId,
        } as Record<string, unknown>,
      },
    });

    return result.count > 0;
  }

  async releaseWebhookEvent(
    eventId: string,
    provider: PaymentProvider,
  ) {
    return this.prisma.webhookEvent.update({
      where: {
        provider: provider as any,
        eventId,
      },
      data: {
        processedAt: null,
      },
    });
  }

  async findReadyForProcessing(
    provider?: PaymentProvider,
    limit = 10,
  ) {
    const where: any = {
      processed: false,
      OR: [
        { processedAt: null },
        { processedAt: { lt: new Date(Date.now() - 300000) } },
      ],
    };
    if (provider) {
      where.provider = provider as any;
    }

    return this.prisma.webhookEvent.findMany({
      where,
      take: limit,
      orderBy: { createdAt: 'asc' },
    });
  }

  private async ensureBillingAccount(
    tx: { billingAccount: { findFirst: any; create: any } },
    userId: string,
    organizationId?: string,
  ) {
    const where = organizationId
      ? { organizationId }
      : { ownerId: userId };

    const existing = await tx.billingAccount.findFirst({ where });
    if (existing) return existing;

    return tx.billingAccount.create({
      data: organizationId
        ? {
            type: 'organization',
            organizationId,
            email: `${userId}@agrimap.ai`,
            name: `Organization ${organizationId}`,
            currency: 'IDR',
          }
        : {
            type: 'individual',
            ownerId: userId,
            email: `${userId}@agrimap.ai`,
            name: `User ${userId}`,
            currency: 'IDR',
          },
    });
  }

  private mapInvoiceToPaymentInvoice(invoice: any): PaymentInvoice {
    const metadata = invoice.metadata as Record<string, unknown> | undefined;
    return {
      id: invoice.id,
      userId: (metadata?.userId as string) ?? '',
      plan: (metadata?.plan as string) ?? '',
      sessionId: (metadata?.sessionId as string) ?? '',
      amount: invoice.amount,
      currency: invoice.currency,
      status: this.mapInvoiceStatusToPaymentStatus(invoice.status),
      provider: (metadata?.provider as PaymentProvider) ?? 'stripe',
      createdAt: invoice.createdAt.toISOString(),
    };
  }

  private mapPaymentToPaymentTransaction(payment: any): PaymentTransaction {
    const metadata = payment.metadata as Record<string, unknown> | undefined;
    return {
      id: payment.id,
      userId: (metadata?.userId as string) ?? '',
      type: (metadata?.type as 'checkout' | 'webhook' | 'portal') ?? 'checkout',
      plan: (metadata?.plan as string) ?? '',
      provider: payment.provider as PaymentProvider,
      status: payment.status as string,
      createdAt: payment.createdAt.toISOString(),
      metadata: metadata as Record<string, unknown> | undefined,
    };
  }

  private mapInvoiceStatusToPaymentStatus(status: any): 'paid' | 'pending' | 'failed' {
    switch (status) {
      case 'PAID': return 'paid';
      case 'OPEN': return 'pending';
      case 'VOID': return 'failed';
      default: return 'pending';
    }
  }

  private mapPaymentStatusToInvoiceStatus(status: string): any {
    switch (status) {
      case 'paid': return 'PAID';
      case 'pending': return 'OPEN';
      case 'failed': return 'VOID';
      default: return 'DRAFT';
    }
  }

  private mapPaymentStatusToPaymentStatus(status: string): any {
    switch (status) {
      case 'paid': return 'PAID';
      case 'pending': return 'PENDING';
      case 'failed': return 'FAILED';
      default: return 'PENDING';
    }
  }
}
