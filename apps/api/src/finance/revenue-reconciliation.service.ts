import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { FinanceScopeService } from '../finance/finance-scope.service.js';

export type ReconciliationEntry = {
  id: string;
  providerTransactionId: string;
  provider: string;
  grossAmountMinor: number;
  providerFeeMinor: number;
  netAmountMinor: number;
  currency: string;
  settlementDate: string | null;
  status: 'PENDING' | 'MATCHED' | 'UNMATCHED' | 'RESOLVED';
  invoiceId: string | null;
  paymentId: string | null;
  matchedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ReconciliationSummary = {
  totalGrossMinor: number;
  totalProviderFeesMinor: number;
  totalNetMinor: number;
  totalRefundsMinor: number;
  byStatus: Record<string, number>;
  byProvider: Record<string, number>;
  unreconciledCount: number;
};

/**
 * RevenueReconciliationService connects verified provider transactions with
 * Platform Finance. It tracks gross transaction amounts, provider fees,
 * refunds, net settlements, settlement dates, and reconciliation status.
 *
 * Key principle: a successful payment notification does NOT equal settlement
 * into the company bank account. Reconciliation is a separate process that
 * matches provider transactions against actual settlements.
 */
@Injectable()
export class RevenueReconciliationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly financeScope: FinanceScopeService,
  ) {}

  /**
   * Creates or updates a reconciliation entry for a provider transaction.
   * Idempotent by (provider, providerTransactionId).
   */
  async reconcileTransaction(actorId: string, dto: {
    providerTransactionId: string;
    provider: string;
    grossAmountMinor: number;
    providerFeeMinor?: number;
    currency: string;
    settlementDate?: string;
    invoiceId?: string;
    paymentId?: string;
    notes?: string;
  }): Promise<ReconciliationEntry> {
    // Authorization: reconciliation is platform-scoped (ADMIN only).
    const platformEntity = await this.financeScope.getPlatformFinanceEntity();
    // Note: actorId is recorded for audit; platform access is enforced by caller.

    const {
      providerTransactionId,
      provider,
      grossAmountMinor,
      providerFeeMinor = 0,
      currency,
      settlementDate,
      invoiceId,
      paymentId,
      notes,
    } = dto;

    if (!Number.isInteger(grossAmountMinor) || grossAmountMinor < 0) {
      throw new BadRequestException('grossAmountMinor must be a non-negative integer.');
    }
    if (!Number.isInteger(providerFeeMinor) || providerFeeMinor < 0) {
      throw new BadRequestException('providerFeeMinor must be a non-negative integer.');
    }

    const netAmountMinor = grossAmountMinor - providerFeeMinor;
    const now = new Date();

    // Check for existing reconciliation entry (idempotency).
    const existing = await this.prisma.payment.findFirst({
      where: {
        provider: provider as any,
        providerPaymentId: providerTransactionId,
      },
    });

    // Determine reconciliation status.
    let status: 'PENDING' | 'MATCHED' | 'UNMATCHED' | 'RESOLVED' = 'PENDING';
    if (paymentId && invoiceId) {
      status = 'MATCHED';
    } else if (paymentId || invoiceId) {
      status = 'UNMATCHED';
    }

    let entry;
    if (existing) {
      // Update existing payment's metadata with reconciliation info.
      entry = await this.prisma.payment.update({
        where: { id: existing.id },
        data: {
          metadata: {
            ...(existing.metadata ?? {}),
            reconciliation: {
              providerTransactionId,
              provider,
              grossAmountMinor,
              providerFeeMinor,
              netAmountMinor,
              currency,
              settlementDate: settlementDate ?? null,
              status,
              invoiceId: invoiceId ?? null,
              paymentId: paymentId ?? null,
              matchedAt: status === 'MATCHED' ? now.toISOString() : null,
              notes,
              updatedAt: now.toISOString(),
            },
          },
        },
      });
    } else {
      // Create a reconciliation tracking record as a payment entry.
      entry = await this.prisma.payment.create({
        data: {
          billingAccountId: await this.getPlatformBillingAccountId(),
          provider: provider as any,
          providerPaymentId: providerTransactionId,
          amount: grossAmountMinor,
          currency,
          status: 'PENDING',
          metadata: {
            kind: 'RECONCILIATION_ENTRY',
            providerTransactionId,
            provider,
            grossAmountMinor,
            providerFeeMinor,
            netAmountMinor,
            currency,
            settlementDate: settlementDate ?? null,
            status,
            invoiceId: invoiceId ?? null,
            paymentId: paymentId ?? null,
            matchedAt: status === 'MATCHED' ? now.toISOString() : null,
            notes,
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
          },
        },
      });
    }

    return this.mapToReconciliationEntry(entry);
  }

  /**
   * Lists all reconciliation entries with optional provider filter.
   */
  async listReconciliations(options: {
    provider?: string;
    status?: 'PENDING' | 'MATCHED' | 'UNMATCHED' | 'RESOLVED';
    skip?: number;
    take?: number;
  }): Promise<ReconciliationEntry[]> {
    const where: Record<string, unknown> = {
      metadata: {
        path: ['kind'],
        equals: 'RECONCILIATION_ENTRY',
      },
    };
    if (options.provider) {
      where.provider = options.provider as any;
    }
    if (options.status) {
      where.metadata = {
        ...(where.metadata as Record<string, unknown>),
        path: ['status'],
        equals: options.status,
      };
    }

    const payments = await this.prisma.payment.findMany({
      where: where as any,
      orderBy: { createdAt: 'desc' },
      skip: options.skip,
      take: options.take,
    });

    return payments.map((p: any) => this.mapToReconciliationEntry(p));
  }

  /**
   * Gets a reconciliation summary with totals by status and provider.
   */
  async getReconciliationSummary(): Promise<ReconciliationSummary> {
    const entries = await this.prisma.payment.findMany({
      where: {
        metadata: {
          path: ['kind'],
          equals: 'RECONCILIATION_ENTRY',
        },
      },
    });

    let totalGrossMinor = 0;
    let totalProviderFeesMinor = 0;
    let totalNetMinor = 0;
    let totalRefundsMinor = 0;
    const byStatus: Record<string, number> = {};
    const byProvider: Record<string, number> = {};
    let unreconciledCount = 0;

    for (const p of entries) {
      const meta = (p.metadata ?? {}) as Record<string, unknown>;
      const gross = Number(meta.grossAmountMinor ?? 0);
      const fee = Number(meta.providerFeeMinor ?? 0);
      const net = Number(meta.netAmountMinor ?? 0);
      const status = String(meta.status ?? 'PENDING');
      const provider = String(meta.provider ?? p.provider);

      totalGrossMinor += gross;
      totalProviderFeesMinor += fee;
      totalNetMinor += net;

      byStatus[status] = (byStatus[status] ?? 0) + 1;
      byProvider[provider] = (byProvider[provider] ?? 0) + 1;

      if (status !== 'MATCHED' && status !== 'RESOLVED') {
        unreconciledCount += 1;
      }
    }

    // Count refunds from payment records.
    const refunds = await this.prisma.payment.aggregate({
      where: {
        status: 'REFUNDED',
      },
      _sum: { refundAmount: true },
    });
    totalRefundsMinor = Number(refunds._sum.refundAmount ?? 0);

    return {
      totalGrossMinor,
      totalProviderFeesMinor,
      totalNetMinor,
      totalRefundsMinor,
      byStatus,
      byProvider,
      unreconciledCount,
    };
  }

  /**
   * Marks a reconciliation entry as RESOLVED (manually resolved).
   */
  async resolveReconciliation(
    actorId: string,
    entryId: string,
    notes?: string,
  ): Promise<ReconciliationEntry> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: entryId },
    });
    if (!payment) {
      throw new NotFoundException('Reconciliation entry not found.');
    }

    const meta = (payment.metadata ?? {}) as Record<string, unknown>;
    if (meta.kind !== 'RECONCILIATION_ENTRY') {
      throw new BadRequestException('Entry is not a reconciliation record.');
    }

    const updated = await this.prisma.payment.update({
      where: { id: entryId },
      data: {
        metadata: {
          ...meta,
          status: 'RESOLVED',
          notes: notes ?? meta.notes,
          updatedAt: new Date().toISOString(),
        },
      },
    });

    return this.mapToReconciliationEntry(updated);
  }

  // ---- Private helpers ------------------------------------------------------

  private async getPlatformBillingAccountId(): Promise<string> {
    const account = await this.prisma.billingAccount.findFirst({
      where: { type: 'platform' },
    });
    if (account) return account.id;

    const created = await this.prisma.billingAccount.create({
      data: {
        type: 'platform',
        email: 'platform@agrimap.ai',
        name: 'Platform Finance Account',
        currency: 'IDR',
      },
    });
    return created.id;
  }

  private mapToReconciliationEntry(payment: any): ReconciliationEntry {
    const meta = (payment.metadata ?? {}) as Record<string, unknown>;
    return {
      id: payment.id,
      providerTransactionId: payment.providerPaymentId ?? String(meta.providerTransactionId ?? ''),
      provider: String(meta.provider ?? payment.provider),
      grossAmountMinor: Number(meta.grossAmountMinor ?? payment.amount),
      providerFeeMinor: Number(meta.providerFeeMinor ?? 0),
      netAmountMinor: Number(meta.netAmountMinor ?? 0),
      currency: String(meta.currency ?? payment.currency),
      settlementDate: meta.settlementDate as string | null,
      status: meta.status as 'PENDING' | 'MATCHED' | 'UNMATCHED' | 'RESOLVED',
      invoiceId: meta.invoiceId as string | null,
      paymentId: meta.paymentId as string | null,
      matchedAt: meta.matchedAt as string | null,
      notes: meta.notes as string | null,
      createdAt: payment.createdAt.toISOString(),
      updatedAt: payment.updatedAt.toISOString(),
    };
  }
}
