import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { FinanceScopeService } from './finance-scope.service.js';
import type { UserRole } from '../prisma/prisma.types.js';

export interface CustomerFinanceContext {
  userId: string;
  userRole: UserRole;
  financeEntityId: string;
}

export interface AccountBalanceRow {
  code: string;
  name: string;
  type: string;
  debit: number;
  credit: number;
}

interface RevenueEntry {
  lines: Array<{
    debit: unknown;
    credit: unknown;
    chartOfAccount: { code: string; name: string; accountType: string };
  }>;
}

interface ExpenseRow {
  amount: unknown;
  expenseCategory?: { name: string } | null;
}

interface BankAccountRow {
  id: string;
}

interface BankTransactionRow {
  transactionType: string;
  amount: unknown;
}

interface JournalEntryRow {
  lines: Array<{
    debit: unknown;
    credit: unknown;
    chartOfAccount: { code: string; name: string; accountType: string };
    chartOfAccountId: string;
  }>;
}

/**
 * CustomerFinanceService exposes a subscribing organization's own finance
 * workspace. Every method resolves a single ORGANIZATION finance entity and
 * verifies the caller is a member of that organization (explicit membership,
 * never inferred from platform admin status). Customer finance data is never
 * commingled with platform finance data.
 */
@Injectable()
export class CustomerFinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scope: FinanceScopeService,
  ) {}

  private async assertEntity(ctx: CustomerFinanceContext) {
    const entity = await this.scope.assertCanAccess(
      ctx.userId,
      ctx.userRole,
      ctx.financeEntityId,
    );
    if (entity.scope !== 'ORGANIZATION') {
      throw new ForbiddenException(
        'Customer finance requires an organization-scoped finance entity.',
      );
    }
    return entity;
  }

  private validateRange(from: Date, to: Date) {
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new BadRequestException('Invalid date range.');
    }
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
  }

  // ---- Income statement --------------------------------------------------

  async getIncomeStatement(
    ctx: CustomerFinanceContext,
    from: Date,
    to: Date,
  ) {
    this.validateRange(from, to);
    const entity = await this.assertEntity(ctx);

    const [revenueEntries, expenses] = await Promise.all([
      this.prisma.journalEntry.findMany({
        where: {
          financeEntityId: ctx.financeEntityId,
          status: 'POSTED',
          accountingDate: { gte: from, lte: to },
        },
        include: { lines: { include: { chartOfAccount: true } } },
      }),
      this.prisma.expense.findMany({
        where: {
          financeEntityId: ctx.financeEntityId,
          expenseDate: { gte: from, lte: to },
          status: { in: ['APPROVED', 'PAID'] },
        },
      }),
    ]);

    const revenueAccounts: Array<{ code: string; name: string; amount: number }> = [];
    let totalRevenue = 0;
    for (const entry of revenueEntries as RevenueEntry[]) {
      for (const line of entry.lines) {
        if (line.chartOfAccount.accountType !== 'REVENUE') continue;
        const amount = Number(line.credit) - Number(line.debit);
        totalRevenue += amount;
        revenueAccounts.push({
          code: line.chartOfAccount.code,
          name: line.chartOfAccount.name,
          amount,
        });
      }
    }

    const expenseAccounts: Array<{ code: string; name: string; amount: number }> = [];
    let totalExpenses = 0;
    for (const expense of expenses as ExpenseRow[]) {
      const amount = Number(expense.amount);
      totalExpenses += amount;
      expenseAccounts.push({
        code: (expense.expenseCategory as { name?: string } | null)?.name ??
          'UNCATEGORIZED',
        name: (expense.expenseCategory as { name?: string } | null)?.name ??
          'Uncategorized',
        amount,
      });
    }

    return {
      scope: 'ORGANIZATION',
      financeEntityId: ctx.financeEntityId,
      currency: entity.functionalCurrency,
      from: from.toISOString(),
      to: to.toISOString(),
      totalRevenue,
      totalExpenses,
      netIncome: totalRevenue - totalExpenses,
      revenueAccounts,
      expenseAccounts,
    };
  }

  // ---- Accounts receivable ----------------------------------------------

  async getReceivables(ctx: CustomerFinanceContext, status?: string) {
    await this.assertEntity(ctx);
    return this.prisma.accountsReceivable.findMany({
      where: {
        financeEntityId: ctx.financeEntityId,
        ...(status ? { status } : {}),
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  // ---- Accounts payable --------------------------------------------------

  async getPayables(ctx: CustomerFinanceContext, status?: string) {
    await this.assertEntity(ctx);
    return this.prisma.accountsPayable.findMany({
      where: {
        financeEntityId: ctx.financeEntityId,
        ...(status ? { status } : {}),
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  // ---- Cashflow ----------------------------------------------------------

  async getCashflow(ctx: CustomerFinanceContext, from: Date, to: Date) {
    this.validateRange(from, to);
    const entity = await this.assertEntity(ctx);

    const bankAccounts = await this.prisma.bankAccount.findMany({
      where: { financeEntityId: ctx.financeEntityId, isActive: true },
    }) as BankAccountRow[];

    const bankAccountIds = bankAccounts.map((a) => a.id);
    const transactions =
      bankAccountIds.length > 0
        ? (await this.prisma.bankTransaction.findMany({
            where: {
              bankAccountId: { in: bankAccountIds },
              transactionDate: { gte: from, lte: to },
            },
          })) as BankTransactionRow[]
        : [];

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
      scope: 'ORGANIZATION',
      financeEntityId: ctx.financeEntityId,
      currency: entity.functionalCurrency,
      from: from.toISOString(),
      to: to.toISOString(),
      inflow,
      outflow,
      net: inflow - outflow,
      transactionCount: transactions.length,
    };
  }

  // ---- Trial balance -----------------------------------------------------

  async getTrialBalance(ctx: CustomerFinanceContext, asOfDate?: Date) {
    const asOf = asOfDate ?? new Date();
    const entity = await this.assertEntity(ctx);

    const entries = await this.prisma.journalEntry.findMany({
      where: {
        financeEntityId: ctx.financeEntityId,
        status: 'POSTED',
        accountingDate: { lte: asOf },
      },
      include: { lines: { include: { chartOfAccount: true } } },
    }) as JournalEntryRow[];

    const map = new Map<string, AccountBalanceRow>();
    for (const entry of entries) {
      for (const line of entry.lines) {
        const row =
          map.get(line.chartOfAccountId) ?? {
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

    const accounts = Array.from(map.values());
    const totalDebit = accounts.reduce((s, b) => s + b.debit, 0);
    const totalCredit = accounts.reduce((s, b) => s + b.credit, 0);
    return {
      asOf: asOf.toISOString(),
      currency: entity.functionalCurrency,
      accounts,
      totalDebit,
      totalCredit,
      balanced: Math.abs(totalDebit - totalCredit) < 0.001,
    };
  }
}