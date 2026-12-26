import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PlatformFinanceService } from './platform-finance.service.js';
import type { PlatformFinanceContext } from './platform-finance.service.js';

const ENTITY = {
  id: 'fe_platform',
  key: 'platform',
  name: 'AgriMap AI',
  scope: 'PLATFORM',
  functionalCurrency: 'IDR',
  reportingCurrency: 'IDR',
  accountingPeriod: null,
  timezone: 'Asia/Jakarta',
  country: 'ID',
  taxConfig: { vatPercent: 11 },
  organizationId: null,
};

function line(
  chartOfAccountId: string,
  code: string,
  name: string,
  accountType: string,
  debit: number,
  credit: number,
) {
  return {
    chartOfAccountId,
    debit,
    credit,
    chartOfAccount: { code, name, accountType },
  };
}

function makeMockPrisma(): any {
  return {
    journalEntry: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    accountsReceivable: { findMany: vi.fn() },
    accountsPayable: { findMany: vi.fn() },
    bankAccount: { findMany: vi.fn() },
    bankTransaction: { findMany: vi.fn() },
    financeEntity: { update: vi.fn() },
  } as any;
}

function makeMockScope(): any {
  return {
    assertPlatformAccess: vi.fn().mockResolvedValue(ENTITY),
    recordAudit: vi.fn().mockResolvedValue({ id: 'audit_1' }),
  } as any;
}

function makeMockChartOfAccounts(): any {
  return { findAll: vi.fn().mockResolvedValue([]) } as any;
}

function makeMockJournalEntries(): any {
  return {
    create: vi.fn(),
    post: vi.fn(),
    findAll: vi.fn().mockResolvedValue([]),
  } as any;
}

const ctx: PlatformFinanceContext = { userId: 'admin_1', userRole: 'ADMIN' };

describe('PlatformFinanceService - platform-scoped accounting', () => {
  let prisma: any;
  let scope: any;
  let coa: any;
  let journalEntries: any;
  let service: PlatformFinanceService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    scope = makeMockScope();
    coa = makeMockChartOfAccounts();
    journalEntries = makeMockJournalEntries();
    service = new PlatformFinanceService(prisma, scope, coa, journalEntries);
  });

  it('getProfitAndLoss: revenue is credit-nature, expense is debit-nature', async () => {
    (prisma.journalEntry.findMany as any).mockResolvedValue([
      {
        lines: [
          line('acc_sales', '4000', 'Sales', 'REVENUE', 0, 1000),
          line('acc_sub', '4100', 'Subscriptions', 'REVENUE', 0, 500),
          line('acc_cogs', '5000', 'Infrastructure', 'EXPENSE', 300, 0),
          line('acc_payroll', '5100', 'Payroll', 'EXPENSE', 200, 0),
          line('acc_cash', '1000', 'Cash', 'ASSET', 1000, 0),
        ],
      },
    ]);

    const result = await service.getProfitAndLoss(
      ctx,
      new Date('2026-01-01'),
      new Date('2026-12-31'),
    );

    expect(result.totalRevenue).toBe(1500);
    expect(result.totalExpenses).toBe(500);
    expect(result.netIncome).toBe(1000);
    expect(result.revenueAccounts).toHaveLength(2);
    expect(result.expenseAccounts).toHaveLength(2);
  });

  it('getBalanceSheet: assets equal liabilities plus equity', async () => {
    (prisma.journalEntry.findMany as any).mockResolvedValue([
      {
        lines: [
          line('acc_cash', '1000', 'Cash', 'ASSET', 1500, 0),
          line('acc_loan', '2000', 'Loan', 'LIABILITY', 0, 500),
          line('acc_equity', '3000', 'Equity', 'EQUITY', 0, 1000),
        ],
      },
    ]);

    const result = await service.getBalanceSheet(ctx, new Date('2026-12-31'));

    expect(result.totalAssets).toBe(1500);
    expect(result.totalLiabilities).toBe(500);
    expect(result.totalEquity).toBe(1000);
    expect(result.balanced).toBe(true);
  });

  it('getCashflow: CREDIT is inflow, DEBIT/FEE is outflow', async () => {
    (prisma.bankTransaction.findMany as any).mockResolvedValue([
      { transactionType: 'CREDIT', amount: 1000 },
      { transactionType: 'CREDIT', amount: 500 },
      { transactionType: 'DEBIT', amount: 200 },
      { transactionType: 'FEE', amount: 5 },
      { transactionType: 'TRANSFER', amount: 9999 },
    ]);

    const result = await service.getCashflow(
      ctx,
      new Date('2026-01-01'),
      new Date('2026-12-31'),
    );

    expect(result.inflow).toBe(1500);
    expect(result.outflow).toBe(205);
    expect(result.net).toBe(1295);
    expect(result.transactionCount).toBe(5);
  });

  it('getRevenueBySource: groups revenue by sourceDocumentType', async () => {
    (prisma.journalEntry.findMany as any).mockResolvedValue([
      {
        sourceDocumentType: 'SUBSCRIPTION',
        lines: [line('acc_sub', '4100', 'Subscriptions', 'REVENUE', 0, 500)],
      },
      {
        sourceDocumentType: 'PROFESSIONAL_SERVICE',
        lines: [line('acc_svc', '4200', 'Mapping Service', 'REVENUE', 0, 300)],
      },
      {
        sourceDocumentType: 'SUBSCRIPTION',
        lines: [line('acc_sub', '4100', 'Subscriptions', 'REVENUE', 0, 200)],
      },
      {
        sourceDocumentType: null,
        lines: [line('acc_misc', '4900', 'Misc', 'REVENUE', 0, 50)],
      },
    ]);

    const result = await service.getRevenueBySource(
      ctx,
      new Date('2026-01-01'),
      new Date('2026-12-31'),
    );

    const map = new Map(result.bySource.map((r) => [r.source, r.amount]));
    expect(map.get('SUBSCRIPTION')).toBe(700);
    expect(map.get('PROFESSIONAL_SERVICE')).toBe(300);
    expect(map.get('UNCLASSIFIED')).toBe(50);
    expect(result.total).toBe(1050);
  });

  it('getOverview: aggregates revenue, expenses, cash and AR/AP', async () => {
    (prisma.journalEntry.findMany as any).mockResolvedValue([
      {
        lines: [
          line('acc_sales', '4000', 'Sales', 'REVENUE', 0, 1000),
          line('acc_cogs', '5000', 'Infrastructure', 'EXPENSE', 300, 0),
          line('acc_cash', '1000', 'Cash', 'ASSET', 1000, 0),
        ],
      },
    ]);
    (prisma.accountsReceivable.findMany as any).mockResolvedValue([
      { outstandingAmount: 400 },
    ]);
    (prisma.accountsPayable.findMany as any).mockResolvedValue([
      { outstandingAmount: 150 },
    ]);
    (prisma.bankAccount.findMany as any).mockResolvedValue([
      { balance: 1000, currency: 'IDR' },
      { balance: 250, currency: 'IDR' },
    ]);

    const result = await service.getOverview(ctx);

    expect(result.revenue).toBe(1000);
    expect(result.expenses).toBe(300);
    expect(result.netIncome).toBe(700);
    expect(result.cashBalance).toBe(1250);
    expect(result.accountsReceivableOutstanding).toBe(400);
    expect(result.accountsPayableOutstanding).toBe(150);
    expect(result.scope).toBe('PLATFORM');
  });

  it('getTrialBalance: reports balanced totals', async () => {
    (prisma.journalEntry.findMany as any).mockResolvedValue([
      {
        lines: [
          line('acc_cash', '1000', 'Cash', 'ASSET', 1000, 0),
          line('acc_equity', '3000', 'Equity', 'EQUITY', 0, 1000),
        ],
      },
    ]);

    const result = await service.getTrialBalance(ctx, new Date('2026-12-31'));

    expect(result.totalDebit).toBe(1000);
    expect(result.totalCredit).toBe(1000);
    expect(result.balanced).toBe(true);
  });

  it('createJournalEntry: forces the platform entity and records an audit event', async () => {
    (journalEntries.create as any).mockResolvedValue({ id: 'je_1' });

    const entry = await service.createJournalEntry(ctx, {
      financeEntityId: 'fe_customer_b',
      legalEntityId: 'fe_customer_b',
      journalNumber: 'PF-001',
      accountingDate: '2026-06-01',
      lines: [{ chartOfAccountId: 'acc_cash', debit: 100, credit: 0 }],
    });

    expect(entry).toEqual({ id: 'je_1' });
    expect(journalEntries.create).toHaveBeenCalledWith(
      expect.objectContaining({
        financeEntityId: 'fe_platform',
        legalEntityId: 'fe_customer_b',
        createdBy: 'admin_1',
      }),
    );
    expect(scope.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PLATFORM_JOURNAL_ENTRY_CREATED',
        entityId: 'je_1',
      }),
    );
  });

  it('postJournalEntry: rejects entries that belong to another finance entity', async () => {
    (prisma.journalEntry.findUnique as any).mockResolvedValue({
      id: 'je_customer',
      financeEntityId: 'fe_customer_b',
    });

    await expect(
      service.postJournalEntry(ctx, 'je_customer'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(journalEntries.post).not.toHaveBeenCalled();
  });

  it('postJournalEntry: posts a platform entry and records an audit event', async () => {
    (prisma.journalEntry.findUnique as any).mockResolvedValue({
      id: 'je_platform',
      financeEntityId: 'fe_platform',
    });
    (journalEntries.post as any).mockResolvedValue({ id: 'je_platform', status: 'POSTED' });

    const result = await service.postJournalEntry(ctx, 'je_platform');

    expect(result).toEqual({ id: 'je_platform', status: 'POSTED' });
    expect(journalEntries.post).toHaveBeenCalledWith(
      expect.objectContaining({ journalEntryId: 'je_platform', approvedBy: 'admin_1' }),
    );
    expect(scope.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PLATFORM_JOURNAL_ENTRY_POSTED' }),
    );
  });

  it('updateTaxConfig: persists config and audits the change', async () => {
    (prisma.financeEntity.update as any).mockResolvedValue({
      taxConfig: { vatPercent: 12 },
    });

    const result = await service.updateTaxConfig(ctx, { vatPercent: 12 });

    expect(result).toEqual({ vatPercent: 12 });
    expect(prisma.financeEntity.update).toHaveBeenCalledWith({
      where: { id: 'fe_platform' },
      data: { taxConfig: { vatPercent: 12 } },
    });
    expect(scope.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PLATFORM_TAX_CONFIG_UPDATED' }),
    );
  });

  it('updateTaxConfig: rejects non-object config', async () => {
    await expect(
      service.updateTaxConfig(ctx, [1, 2, 3] as unknown as Record<string, unknown>),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('getCashflow: rejects an inverted date range', async () => {
    await expect(
      service.getCashflow(ctx, new Date('2026-12-31'), new Date('2026-01-01')),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});