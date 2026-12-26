import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { FinanceScopeService } from '../finance/finance-scope.service.js';
import { RevenueReconciliationService } from './revenue-reconciliation.service.js';

function makeMockPrisma(): any {
  const payments: any[] = [];
  const billingAccounts: any[] = [];
  return {
    payment: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        if (where.provider && where.providerPaymentId) {
          return Promise.resolve(
            payments.find((p) => p.provider === where.provider && p.providerPaymentId === where.providerPaymentId) ?? null,
          );
        }
        return Promise.resolve(null);
      }),
      findUnique: vi.fn().mockImplementation(({ where }: { where: any }) => {
        return Promise.resolve(payments.find((p) => p.id === where.id) ?? null);
      }),
      findMany: vi.fn().mockImplementation(({ where, orderBy, skip, take }: any) => {
        let result = [...payments];
        if (where.metadata) {
          const { path, equals } = where.metadata as any;
          if (path?.[0] === 'kind') {
            result = result.filter((p) => (p.metadata as any)?.[path[0]] === equals);
          }
          if (path?.[0] === 'status') {
            result = result.filter((p) => (p.metadata as any)?.[path[0]] === equals);
          }
        }
        if (where.provider) {
          result = result.filter((p) => p.provider === where.provider);
        }
        result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        if (skip !== undefined) result = result.slice(skip);
        if (take !== undefined) result = result.slice(0, take);
        return Promise.resolve(result);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const pay = {
          id: 'pay_' + Date.now(),
          ...args.data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        payments.push(pay);
        return Promise.resolve(pay);
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: any; data: any }) => {
        const idx = payments.findIndex((p) => p.id === where.id);
        if (idx !== -1) {
          payments[idx] = { ...payments[idx], ...data, updatedAt: new Date() };
        }
        return Promise.resolve(payments[idx] ?? {});
      }),
      aggregate: vi.fn().mockResolvedValue({ _sum: { refundAmount: 0 } }),
    },
    billingAccount: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        const found = billingAccounts.find((ba) => {
          if (where.type) return ba.type === where.type;
          return false;
        });
        return Promise.resolve(found ?? null);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const ba = { id: 'ba_' + Date.now(), ...args.data };
        billingAccounts.push(ba);
        return Promise.resolve(ba);
      }),
    },
    $transaction: vi.fn().mockImplementation(async (fn: any) => fn(this)),
  } as any;
}

describe('RevenueReconciliationService - provider-to-platform reconciliation', () => {
  let prisma: any;
  let service: RevenueReconciliationService;
  let financeScope: any;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    financeScope = {
      getPlatformFinanceEntity: vi.fn().mockResolvedValue({ id: 'platform_entity_1' }),
    };
    service = new RevenueReconciliationService(
      prisma as never,
      financeScope as never,
    );
  });

  it('creates a new reconciliation entry for a provider transaction', async () => {
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_platform' });

    const entry = await service.reconcileTransaction('admin_1', {
      providerTransactionId: 'txn_123',
      provider: 'stripe',
      grossAmountMinor: 2_500_000,
      providerFeeMinor: 25_000,
      currency: 'IDR',
      settlementDate: '2026-11-26T10:00:00Z',
      notes: 'Test settlement',
    });

    expect(entry.providerTransactionId).toBe('txn_123');
    expect(entry.provider).toBe('stripe');
    expect(entry.grossAmountMinor).toBe(2_500_000);
    expect(entry.providerFeeMinor).toBe(25_000);
    expect(entry.netAmountMinor).toBe(2_475_000);
    expect(entry.currency).toBe('IDR');
    expect(entry.status).toBe('PENDING');
    expect(entry.grossAmountMinor).toBe(2_500_000);
    expect(prisma.payment.create).toHaveBeenCalled();
  });

  it('is idempotent: updates existing entry by provider transaction ID', async () => {
    const existing = {
      id: 'pay_existing',
      provider: 'stripe',
      providerPaymentId: 'txn_123',
      amount: 2_500_000,
      currency: 'IDR',
      metadata: { kind: 'RECONCILIATION_ENTRY', status: 'PENDING' },
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    (prisma.payment.findFirst as any).mockResolvedValue(existing);
    (prisma.payment.update as any).mockResolvedValue({ ...existing, metadata: { ...existing.metadata, status: 'MATCHED' } });

    const entry = await service.reconcileTransaction('admin_1', {
      providerTransactionId: 'txn_123',
      provider: 'stripe',
      grossAmountMinor: 2_500_000,
      currency: 'IDR',
      invoiceId: 'inv_1',
      paymentId: 'pay_1',
    });

    expect(prisma.payment.update).toHaveBeenCalled();
    expect(entry.status).toBe('MATCHED');
  });

  it('marks status MATCHED when both invoiceId and paymentId provided', async () => {
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_platform' });

    const entry = await service.reconcileTransaction('admin_1', {
      providerTransactionId: 'txn_matched',
      provider: 'stripe',
      grossAmountMinor: 1_000_000,
      currency: 'IDR',
      invoiceId: 'inv_1',
      paymentId: 'pay_1',
    });

    expect(entry.status).toBe('MATCHED');
    expect(entry.invoiceId).toBe('inv_1');
    expect(entry.paymentId).toBe('pay_1');
    expect(entry.matchedAt).not.toBeNull();
  });

  it('marks status UNMATCHED when only one of invoiceId/paymentId provided', async () => {
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_platform' });

    const entry = await service.reconcileTransaction('admin_1', {
      providerTransactionId: 'txn_unmatched',
      provider: 'stripe',
      grossAmountMinor: 1_000_000,
      currency: 'IDR',
      invoiceId: 'inv_1',
    });

    expect(entry.status).toBe('UNMATCHED');
    expect(entry.matchedAt).toBeNull();
  });

  it('rejects negative grossAmountMinor', async () => {
    await expect(
      service.reconcileTransaction('admin_1', {
        providerTransactionId: 'txn_neg',
        provider: 'stripe',
        grossAmountMinor: -100,
        currency: 'IDR',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects negative providerFeeMinor', async () => {
    await expect(
      service.reconcileTransaction('admin_1', {
        providerTransactionId: 'txn_fee',
        provider: 'stripe',
        grossAmountMinor: 1_000_000,
        providerFeeMinor: -50,
        currency: 'IDR',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('lists reconciliation entries with provider filter', async () => {
    (prisma.payment.findMany as any).mockResolvedValue([
      {
        id: 'pay_1',
        provider: 'stripe',
        providerPaymentId: 'txn_1',
        amount: 1_000_000,
        currency: 'IDR',
        metadata: { kind: 'RECONCILIATION_ENTRY', provider: 'stripe', grossAmountMinor: 1_000_000, providerFeeMinor: 10_000, netAmountMinor: 990_000, currency: 'IDR', status: 'MATCHED', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const entries = await service.listReconciliations({ provider: 'stripe' });
    expect(entries).toHaveLength(1);
    expect(entries[0].provider).toBe('stripe');
    expect(entries[0].status).toBe('MATCHED');
  });

  it('lists reconciliation entries with status filter', async () => {
    (prisma.payment.findMany as any).mockResolvedValue([]);

    await service.listReconciliations({ status: 'PENDING' });
    expect(prisma.payment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          metadata: expect.objectContaining({
            path: ['status'],
            equals: 'PENDING',
          }),
        }),
      }),
    );
  });

  it('gets reconciliation summary with totals', async () => {
    (prisma.payment.findMany as any).mockResolvedValue([
      {
        id: 'pay_1',
        provider: 'stripe',
        amount: 1_000_000,
        currency: 'IDR',
        metadata: {
          kind: 'RECONCILIATION_ENTRY',
          provider: 'stripe',
          grossAmountMinor: 1_000_000,
          providerFeeMinor: 10_000,
          netAmountMinor: 990_000,
          currency: 'IDR',
          status: 'MATCHED',
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'pay_2',
        provider: 'midtrans',
        amount: 500_000,
        currency: 'IDR',
        metadata: {
          kind: 'RECONCILIATION_ENTRY',
          provider: 'midtrans',
          grossAmountMinor: 500_000,
          providerFeeMinor: 5_000,
          netAmountMinor: 495_000,
          currency: 'IDR',
          status: 'PENDING',
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    (prisma.payment.aggregate as any).mockResolvedValue({ _sum: { refundAmount: 100_000 } });

    const summary = await service.getReconciliationSummary();

    expect(summary.totalGrossMinor).toBe(1_500_000);
    expect(summary.totalProviderFeesMinor).toBe(15_000);
    expect(summary.totalNetMinor).toBe(1_485_000);
    expect(summary.totalRefundsMinor).toBe(100_000);
    expect(summary.byStatus.MATCHED).toBe(1);
    expect(summary.byStatus.PENDING).toBe(1);
    expect(summary.byProvider.stripe).toBe(1);
    expect(summary.byProvider.midtrans).toBe(1);
    expect(summary.unreconciledCount).toBe(1);
  });

  it('resolves a reconciliation entry', async () => {
    const payment = {
      id: 'pay_1',
      metadata: { kind: 'RECONCILIATION_ENTRY', status: 'PENDING', notes: null },
      provider: 'stripe',
      providerPaymentId: 'txn_1',
      amount: 1_000_000,
      currency: 'IDR',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    (prisma.payment.findUnique as any).mockResolvedValue(payment);
    (prisma.payment.update as any).mockResolvedValue({
      ...payment,
      metadata: { ...payment.metadata, status: 'RESOLVED', notes: 'Manually resolved' },
    });

    const entry = await service.resolveReconciliation('admin_1', 'pay_1', 'Manually resolved');

    expect(entry.status).toBe('RESOLVED');
    expect(entry.notes).toBe('Manually resolved');
    expect(prisma.payment.update).toHaveBeenCalledWith({
      where: { id: 'pay_1' },
      data: expect.objectContaining({
        metadata: expect.objectContaining({ status: 'RESOLVED' }),
      }),
    });
  });

  it('throws NotFoundException when resolving missing entry', async () => {
    (prisma.payment.findUnique as any).mockResolvedValue(null);

    await expect(
      service.resolveReconciliation('admin_1', 'pay_missing'),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws BadRequestException when resolving non-reconciliation entry', async () => {
    const payment = {
      id: 'pay_1',
      metadata: { kind: 'PAYMENT', status: 'PAID' },
    };
    (prisma.payment.findUnique as any).mockResolvedValue(payment);

    await expect(
      service.resolveReconciliation('admin_1', 'pay_1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates a platform billing account when none exists', async () => {
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_platform_new' });

    await service.reconcileTransaction('admin_1', {
      providerTransactionId: 'txn_platform',
      provider: 'stripe',
      grossAmountMinor: 1_000_000,
      currency: 'IDR',
    });

    expect(prisma.billingAccount.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: 'platform' }),
    });
  });
});
