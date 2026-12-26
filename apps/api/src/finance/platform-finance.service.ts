import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { FinanceScopeService } from './finance-scope.service.js';
import { ChartOfAccountsService } from './general-ledger/chart-of-accounts.service.js';
import { JournalEntryService } from './general-ledger/journal-entry.service.js';
import type { CreateJournalEntryDto } from './general-ledger/journal-entry.service.js';
import type { UserRole } from '../prisma/prisma.types.js';

export interface PlatformFinanceContext {
  userId: string;
  userRole: UserRole;
}

export interface BalanceRow {
  code: string;
  name: string;
  type: string;
  debit: number;
  credit: number;
}

/**
 * PlatformFinanceService exposes the AgriMap AI operator's own finance
 * workspace. Every method resolves the single PLATFORM finance entity and
 * re-checks the caller's ADMIN role (defense in depth on top of the route
 * guard), so no customer finance data is ever read here.
 */
@Injectable()
export class PlatformFinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scope: FinanceScopeService,
    private readonly chartOfAccounts: ChartOfAccountsService,
    private readonly journalEntries: JournalEntryService,
  ) {}

  async getOverview(ctx: PlatformFinanceContext) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    const asOf = new Date();
    const balances = await this.computeBalances(entity.id, undefined, asOf);

    const revenue = this.totalRevenue(balances);
    const expenses = this.totalExpenses(balances);
    const [receivables, payables, bankAccounts] = await Promise.all([
      this.prisma.accountsReceivable.findMany({
        where: { financeEntityId: entity.id },
      }) as Promise<Array<{ outstandingAmount: unknown }>>,
      this.prisma.accountsPayable.findMany({
        where: { financeEntityId: entity.id },
      }) as Promise<Array<{ outstandingAmount: unknown }>>,
      this.prisma.bankAccount.findMany({
        where: { financeEntityId: entity.id, isActive: true },
      }) as Promise<Array<{ balance: unknown; currency: string }>>,
    ]);

    const totalDebit = balances.reduce((s, b) => s + b.debit, 0);
    const totalCredit = balances.reduce((s, b) => s + b.credit, 0);

    return {
      scope: 'PLATFORM',
      financeEntityId: entity.id,
      currency: entity.functionalCurrency,
      revenue,
      expenses,
      netIncome: revenue - expenses,
      cashBalance: bankAccounts.reduce((s, a) => s + Number(a.balance), 0),
      accountsReceivableOutstanding: receivables.reduce(
        (s, r) => s + Number(r.outstandingAmount),
        0,
      ),
      accountsPayableOutstanding: payables.reduce(
        (s, p) => s + Number(p.outstandingAmount),
        0,
      ),
      totalDebit,
      totalCredit,
      balanced: Math.abs(totalDebit - totalCredit) < 0.001,
      asOf: asOf.toISOString(),
    };
  }

  async getTrialBalance(ctx: PlatformFinanceContext, asOfDate?: Date) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    const asOf = asOfDate ?? new Date();
    const balances = await this.computeBalances(entity.id, undefined, asOf);
    const totalDebit = balances.reduce((s, b) => s + b.debit, 0);
    const totalCredit = balances.reduce((s, b) => s + b.credit, 0);
    return {
      asOf: asOf.toISOString(),
      currency: entity.functionalCurrency,
      accounts: balances,
      totalDebit,
      totalCredit,
      balanced: Math.abs(totalDebit - totalCredit) < 0.001,
    };
  }

  async getProfitAndLoss(
    ctx: PlatformFinanceContext,
    from: Date,
    to: Date,
  ) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    this.validateRange(from, to);
    const balances = await this.computeBalances(entity.id, from, to);

    const revenueAccounts = balances
      .filter((b) => b.type === 'REVENUE')
      .map((b) => ({ ...b, amount: b.credit - b.debit }));
    const expenseAccounts = balances
      .filter((b) => b.type === 'EXPENSE')
      .map((b) => ({ ...b, amount: b.debit - b.credit }));

    const totalRevenue = revenueAccounts.reduce((s, b) => s + b.amount, 0);
    const totalExpenses = expenseAccounts.reduce((s, b) => s + b.amount, 0);

    return {
      currency: entity.functionalCurrency,
      from: from.toISOString(),
      to: to.toISOString(),
      revenueAccounts,
      expenseAccounts,
      totalRevenue,
      totalExpenses,
      netIncome: totalRevenue - totalExpenses,
    };
  }

  async getBalanceSheet(ctx: PlatformFinanceContext, asOfDate?: Date) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    const asOf = asOfDate ?? new Date();
    const balances = await this.computeBalances(entity.id, undefined, asOf);

    const assets = balances
      .filter((b) => b.type === 'ASSET')
      .map((b) => ({ ...b, amount: b.debit - b.credit }));
    const liabilities = balances
      .filter((b) => b.type === 'LIABILITY')
      .map((b) => ({ ...b, amount: b.credit - b.debit }));
    const equity = balances
      .filter((b) => b.type === 'EQUITY')
      .map((b) => ({ ...b, amount: b.credit - b.debit }));

    const totalAssets = assets.reduce((s, b) => s + b.amount, 0);
    const totalLiabilities = liabilities.reduce((s, b) => s + b.amount, 0);
    const totalEquity = equity.reduce((s, b) => s + b.amount, 0);

    return {
      currency: entity.functionalCurrency,
      asOf: asOf.toISOString(),
      assets,
      liabilities,
      equity,
      totalAssets,
      totalLiabilities,
      totalEquity,
      liabilitiesAndEquity: totalLiabilities + totalEquity,
      balanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.001,
    };
  }

  async getCashflow(ctx: PlatformFinanceContext, from: Date, to: Date) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    this.validateRange(from, to);
    const transactions = (await this.prisma.bankTransaction.findMany({
      where: {
        financeEntityId: entity.id,
        transactionDate: { gte: from, lte: to },
      },
    })) as Array<{ transactionType: string; amount: unknown }>;

    let inflow = 0;
    let outflow = 0;
    for (const tx of transactions) {
      const amount = Number(tx.amount);
      if (tx.transactionType === 'CREDIT') {
        inflow += amount;
      } else if (
        tx.transactionType === 'DEBIT' ||
        tx.transactionType === 'FEE'
      ) {
        outflow += amount;
      }
    }

    return {
      currency: entity.functionalCurrency,
      from: from.toISOString(),
      to: to.toISOString(),
      inflow,
      outflow,
      net: inflow - outflow,
      transactionCount: transactions.length,
    };
  }

  /**
   * Revenue broken down by source (product, plan, add-on, contract, service).
   * The source is the journal entry `sourceDocumentType`, so revenue is never
   * commingled with customer-level detail.
   */
  async getRevenueBySource(
    ctx: PlatformFinanceContext,
    from: Date,
    to: Date,
  ) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    this.validateRange(from, to);
    const entries = await this.prisma.journalEntry.findMany({
      where: {
        financeEntityId: entity.id,
        status: 'POSTED',
        accountingDate: { gte: from, lte: to },
      },
      include: { lines: { include: { chartOfAccount: true } } },
    });

    const bySource = new Map<string, number>();
    for (const entry of entries as Array<{
      sourceDocumentType: string | null;
      lines: Array<{
        debit: unknown;
        credit: unknown;
        chartOfAccount: { accountType: string };
      }>;
    }>) {
      for (const line of entry.lines) {
        if (line.chartOfAccount.accountType !== 'REVENUE') continue;
        const source = entry.sourceDocumentType ?? 'UNCLASSIFIED';
        const amount = Number(line.credit) - Number(line.debit);
        bySource.set(source, (bySource.get(source) ?? 0) + amount);
      }
    }

    return {
      currency: entity.functionalCurrency,
      from: from.toISOString(),
      to: to.toISOString(),
      total: Array.from(bySource.values()).reduce((s, v) => s + v, 0),
      bySource: Array.from(bySource.entries())
        .map(([source, amount]) => ({ source, amount }))
        .sort((a, b) => b.amount - a.amount),
    };
  }

  async getChartOfAccounts(ctx: PlatformFinanceContext) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    return this.chartOfAccounts.findAll(entity.id);
  }

  async getJournalEntries(ctx: PlatformFinanceContext, status?: string) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    return this.journalEntries.findAll(entity.id, status);
  }

  async createJournalEntry(ctx: PlatformFinanceContext, dto: CreateJournalEntryDto) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    const entry = await this.journalEntries.create({
      ...dto,
      financeEntityId: entity.id,
      legalEntityId: dto.legalEntityId ?? entity.id,
      createdBy: ctx.userId,
    });

    await this.scope.recordAudit({
      financeEntityId: entity.id,
      actorId: ctx.userId,
      action: 'PLATFORM_JOURNAL_ENTRY_CREATED',
      entityType: 'JournalEntry',
      entityId: (entry as { id: string }).id,
      newValues: { journalNumber: dto.journalNumber },
    });

    return entry;
  }

  async postJournalEntry(
    ctx: PlatformFinanceContext,
    journalEntryId: string,
  ) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    const entry = (await this.prisma.journalEntry.findUnique({
      where: { id: journalEntryId },
    })) as { id: string; financeEntityId: string } | null;

    if (!entry) {
      throw new NotFoundException('Journal entry not found.');
    }
    if (entry.financeEntityId !== entity.id) {
      throw new NotFoundException('Journal entry not found.');
    }

    const posted = await this.journalEntries.post({
      journalEntryId,
      approvedBy: ctx.userId,
    });

    await this.scope.recordAudit({
      financeEntityId: entity.id,
      actorId: ctx.userId,
      action: 'PLATFORM_JOURNAL_ENTRY_POSTED',
      entityType: 'JournalEntry',
      entityId: journalEntryId,
    });

    return posted;
  }

  async getExpenses(
    ctx: PlatformFinanceContext,
    filters: { status?: string; expenseCategoryId?: string } = {},
  ) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    return this.prisma.expense.findMany({
      where: {
        financeEntityId: entity.id,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.expenseCategoryId
          ? { expenseCategoryId: filters.expenseCategoryId }
          : {}),
      },
      orderBy: { expenseDate: 'desc' },
    });
  }

  async getExpenseCategories(ctx: PlatformFinanceContext) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    return this.prisma.expenseCategory.findMany({
      where: { financeEntityId: entity.id, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async getReceivables(ctx: PlatformFinanceContext, status?: string) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    return this.prisma.accountsReceivable.findMany({
      where: {
        financeEntityId: entity.id,
        ...(status ? { status } : {}),
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  async getPayables(ctx: PlatformFinanceContext, status?: string) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    return this.prisma.accountsPayable.findMany({
      where: {
        financeEntityId: entity.id,
        ...(status ? { status } : {}),
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  async getAuditTrail(
    ctx: PlatformFinanceContext,
    filters: { entityType?: string; actorId?: string; take?: number } = {},
  ) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    const take = Math.min(Math.max(filters.take ?? 100, 1), 500);
    return this.prisma.financeAuditEvent.findMany({
      where: {
        financeEntityId: entity.id,
        ...(filters.entityType ? { entityType: filters.entityType } : {}),
        ...(filters.actorId ? { actorId: filters.actorId } : {}),
      },
      orderBy: { timestamp: 'desc' },
      take,
    });
  }

  async getTaxConfig(ctx: PlatformFinanceContext) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    return entity.taxConfig ?? {};
  }

  async updateTaxConfig(
    ctx: PlatformFinanceContext,
    taxConfig: Record<string, unknown>,
  ) {
    const entity = await this.scope.assertPlatformAccess(ctx.userId, ctx.userRole);
    if (
      taxConfig === null ||
      typeof taxConfig !== 'object' ||
      Array.isArray(taxConfig)
    ) {
      throw new BadRequestException('Tax config must be a JSON object.');
    }

    const updated = await this.prisma.financeEntity.update({
      where: { id: entity.id },
      data: { taxConfig: taxConfig as any },
    });

    await this.scope.recordAudit({
      financeEntityId: entity.id,
      actorId: ctx.userId,
      action: 'PLATFORM_TAX_CONFIG_UPDATED',
      entityType: 'FinanceEntity',
      entityId: entity.id,
      oldValues: entity.taxConfig,
      newValues: taxConfig,
    });

    return (updated as { taxConfig: unknown }).taxConfig ?? {};
  }

  private async computeBalances(
    financeEntityId: string,
    from?: Date,
    to?: Date,
  ): Promise<BalanceRow[]> {
    const entries = (await this.prisma.journalEntry.findMany({
      where: {
        financeEntityId,
        status: 'POSTED',
        accountingDate: {
          ...(from ? { gte: from } : {}),
          ...(to ? { lte: to } : {}),
        },
      },
      include: { lines: { include: { chartOfAccount: true } } },
    })) as Array<{
      lines: Array<{
        chartOfAccountId: string;
        debit: unknown;
        credit: unknown;
        chartOfAccount: { code: string; name: string; accountType: string };
      }>;
    }>;

    const map = new Map<string, BalanceRow>();
    for (const entry of entries) {
      for (const line of entry.lines) {
        const row = map.get(line.chartOfAccountId) ?? {
          code: line.chartOfAccount.code,
          name: line.chartOfAccount.name,
          type: line.chartOfAccount.accountType,
          debit: 0,
          credit: 0,
        };
        row.debit += Number(line.debit);
        row.credit += Number(line.credit);
        map.set(line.chartOfAccountId, row);
      }
    }
    return Array.from(map.values());
  }

  private totalRevenue(balances: BalanceRow[]): number {
    return balances
      .filter((b) => b.type === 'REVENUE')
      .reduce((s, b) => s + (b.credit - b.debit), 0);
  }

  private totalExpenses(balances: BalanceRow[]): number {
    return balances
      .filter((b) => b.type === 'EXPENSE')
      .reduce((s, b) => s + (b.debit - b.credit), 0);
  }

  private validateRange(from: Date, to: Date) {
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new BadRequestException('Invalid date range.');
    }
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
  }
}