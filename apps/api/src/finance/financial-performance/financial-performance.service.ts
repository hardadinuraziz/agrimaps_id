import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import { ExchangeRateService } from '../multi-currency/exchange-rate.service.js';
import type {
  AccountsReceivableAgingDto,
  AccountsReceivableAgingResult,
  ArAgingBucket,
  CustomerProfitabilityDto,
  CustomerProfitabilityResult,
  ExpensePerformanceDto,
  ExpensePerformanceResult,
  FinancialPerformanceSummaryDto,
  FinancialPerformanceSummaryResult,
  GrossMarginDto,
  GrossMarginResult,
  MultiCurrencyReportDto,
  MultiCurrencyReportResult,
  PaymentCollectionRateDto,
  PaymentCollectionRateResult,
  PeriodPoint,
  RevenuePerformanceDto,
  RevenuePerformanceResult,
  SubscriptionRevenueDto,
  SubscriptionRevenueResult,
} from './financial-performance.dto.js';

const MINOR_UNITS_DEFAULT = 2;

function toMajorUnits(amount: number | bigint | null | undefined): number {
  const value = amount == null ? 0 : Number(amount);
  return value / Math.pow(10, MINOR_UNITS_DEFAULT);
}

function parseDate(value: string | undefined, field: string): Date {
  if (!value) {
    throw new BadRequestException(`Missing required parameter: ${field}`);
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new BadRequestException(`Invalid date for ${field}: ${value}`);
  }
  return d;
}

function periodLabel(date: Date, groupBy: string): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  switch (groupBy) {
    case 'DAY':
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    case 'WEEK':
      const week = Math.ceil((d - 1) / 7);
      return `${y}-W${String(week).padStart(2, '0')}`;
    case 'MONTH':
      return `${y}-${String(m).padStart(2, '0')}`;
    case 'QUARTER':
      const q = Math.floor((m - 1) / 3) + 1;
      return `${y}-Q${q}`;
    case 'YEAR':
      return String(y);
    default:
      return `${y}-${String(m).padStart(2, '0')}`;
  }
}

@Injectable()
export class FinancialPerformanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly exchangeRate: ExchangeRateService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);
  }

  // ============ Revenue Performance ============

  async getRevenuePerformance(
    organizationId: string,
    userId: string,
    dto: RevenuePerformanceDto,
  ): Promise<RevenuePerformanceResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const groupBy = dto.groupBy ?? 'MONTH';
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();

    const billingAccount = await this.prisma.billingAccount.findFirst({
      where: { organizationId },
    });
    if (!billingAccount) {
      return this.emptyRevenueResult(targetCurrency, from, to, groupBy);
    }

    const invoices = (await this.prisma.invoice.findMany({
      where: {
        billingAccountId: billingAccount.id,
        createdAt: { gte: from, lte: to },
      },
      orderBy: { createdAt: 'asc' },
    })) as Array<{
      id: string;
      number: string;
      status: string;
      amount: number;
      currency: string;
      taxAmount: number;
      totalAmount: number;
      paidAt: Date | null;
      createdAt: Date;
      metadata: Record<string, unknown>;
    }>;

    const byCurrency = new Map<string, {
      revenue: number;
      tax: number;
      total: number;
      count: number;
      paidCount: number;
      byPeriod: Map<string, number>;
      bySource: Map<string, number>;
      customers: Map<string, { name: string; amount: number }>;
    }>();

    for (const inv of invoices) {
      const cur = (inv.currency ?? 'IDR').toUpperCase();
      let bucket = byCurrency.get(cur);
      if (!bucket) {
        bucket = {
          revenue: 0,
          tax: 0,
          total: 0,
          count: 0,
          paidCount: 0,
          byPeriod: new Map(),
          bySource: new Map(),
          customers: new Map(),
        };
        byCurrency.set(cur, bucket);
      }

      const tax = toMajorUnits(inv.taxAmount);
      const total = toMajorUnits(inv.totalAmount);
      const period = periodLabel(inv.createdAt, groupBy);

      bucket.revenue += total;
      bucket.tax += tax;
      bucket.total += total;
      bucket.count += 1;
      if (inv.status === 'PAID') {
        bucket.paidCount += 1;
      }

      bucket.byPeriod.set(period, (bucket.byPeriod.get(period) ?? 0) + total);

      const source = (inv.metadata as Record<string, unknown> | undefined)?.sourceDocumentType
        ?? (inv.metadata as Record<string, unknown> | undefined)?.kind
        ?? 'INVOICE';
      bucket.bySource.set(String(source), (bucket.bySource.get(String(source)) ?? 0) + total);

      const customerName = String((inv.metadata as Record<string, unknown> | undefined)?.customerName ?? inv.number);
      const customerId = String((inv.metadata as Record<string, unknown> | undefined)?.customerId ?? '');
      const key = customerId || customerName;
      const existing = bucket.customers.get(key);
      if (existing) {
        existing.amount += total;
      } else {
        bucket.customers.set(key, { name: customerName, amount: total });
      }
    }

    // Pick the target currency bucket, or aggregate all converted to target
    let resultCurrency = targetCurrency;
    let totalRevenue = 0;
    let totalTax = 0;
    let totalAmount = 0;
    let invoiceCount = 0;
    let paidInvoiceCount = 0;
    const byPeriod = new Map<string, number>();
    const bySource = new Map<string, number>();
    const customers = new Map<string, { name: string; amount: number }>();

    const targetBucket = byCurrency.get(targetCurrency);
    if (targetBucket) {
      resultCurrency = targetCurrency;
      totalRevenue = targetBucket.revenue;
      totalTax = targetBucket.tax;
      totalAmount = targetBucket.total;
      invoiceCount = targetBucket.count;
      paidInvoiceCount = targetBucket.paidCount;
      for (const [p, v] of targetBucket.byPeriod) byPeriod.set(p, v);
      for (const [s, v] of targetBucket.bySource) bySource.set(s, v);
      for (const [k, v] of targetBucket.customers) customers.set(k, v);
    } else {
      // Convert all currency buckets to target currency using latest rates
      for (const [cur, bucket] of byCurrency) {
        let rate = 1;
        if (cur !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
            rate = rateInfo.rate;
          } catch {
            rate = 1;
          }
        }
        totalRevenue += bucket.revenue * rate;
        totalTax += bucket.tax * rate;
        totalAmount += bucket.total * rate;
        invoiceCount += bucket.count;
        paidInvoiceCount += bucket.paidCount;
        for (const [p, v] of bucket.byPeriod) {
          byPeriod.set(p, (byPeriod.get(p) ?? 0) + v * rate);
        }
        for (const [s, v] of bucket.bySource) {
          bySource.set(s, (bySource.get(s) ?? 0) + v * rate);
        }
        for (const [k, v] of bucket.customers) {
          const existing = customers.get(k);
          if (existing) {
            existing.amount += v.amount * rate;
          } else {
            customers.set(k, { ...v, amount: v.amount * rate });
          }
        }
      }
    }

    const collectionRate = invoiceCount > 0 ? paidInvoiceCount / invoiceCount : 0;

    const byPeriodArr: PeriodPoint[] = Array.from(byPeriod.entries())
      .map(([period, amount]) => ({ period, start: '', end: '', amount, currency: resultCurrency }))
      .sort((a, b) => a.period.localeCompare(b.period));

    const bySourceArr = Array.from(bySource.entries())
      .map(([source, amount]) => ({ source, amount, currency: resultCurrency }))
      .sort((a, b) => b.amount - a.amount);

    const topCustomers = Array.from(customers.entries())
      .map(([key, { name, amount }]) => ({
        customerName: name,
        customerId: key || null,
        amount,
        currency: resultCurrency,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    return {
      currency: resultCurrency,
      totalRevenue,
      totalTax,
      totalAmount,
      invoiceCount,
      paidInvoiceCount,
      collectionRate,
      byPeriod: byPeriodArr,
      bySource: bySourceArr,
      topCustomers,
    };
  }

  private emptyRevenueResult(
    currency: string,
    _from: Date,
    _to: Date,
    _groupBy: string,
  ): RevenuePerformanceResult {
    return {
      currency,
      totalRevenue: 0,
      totalTax: 0,
      totalAmount: 0,
      invoiceCount: 0,
      paidInvoiceCount: 0,
      collectionRate: 0,
      byPeriod: [],
      bySource: [],
      topCustomers: [],
    };
  }

  // ============ Expense Performance ============

  async getExpensePerformance(
    organizationId: string,
    userId: string,
    dto: ExpensePerformanceDto,
  ): Promise<ExpensePerformanceResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const groupBy = dto.groupBy ?? 'MONTH';
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();

    const financeEntity = await this.prisma.financeEntity.findFirst({
      where: { scope: 'ORGANIZATION', organizationId },
    });
    if (!financeEntity) {
      return {
        currency: targetCurrency,
        totalExpenses: 0,
        expenseCount: 0,
        byPeriod: [],
        byCategory: [],
        topVendors: [],
      };
    }

    const expenses = (await this.prisma.expense.findMany({
      where: {
        financeEntityId: financeEntity.id,
        expenseDate: { gte: from, lte: to },
        status: { in: ['APPROVED', 'PAID'] },
      },
      include: { expenseCategory: true },
      orderBy: { expenseDate: 'asc' },
    })) as Array<{
      id: string;
      amount: number;
      currency: string;
      description: string | null;
      vendor: string | null;
      expenseDate: Date;
      status: string;
      expenseCategory: { id: string; name: string; code: string | null } | null;
    }>;

    const byCurrency = new Map<string, {
      total: number;
      count: number;
      byPeriod: Map<string, number>;
      byCategory: Map<string, { code: string | null; amount: number }>;
      byVendor: Map<string, number>;
    }>();

    for (const exp of expenses) {
      const cur = (exp.currency ?? 'IDR').toUpperCase();
      let bucket = byCurrency.get(cur);
      if (!bucket) {
        bucket = {
          total: 0,
          count: 0,
          byPeriod: new Map(),
          byCategory: new Map(),
          byVendor: new Map(),
        };
        byCurrency.set(cur, bucket);
      }

      const amount = toMajorUnits(exp.amount);
      const period = periodLabel(exp.expenseDate, groupBy);

      bucket.total += amount;
      bucket.count += 1;
      bucket.byPeriod.set(period, (bucket.byPeriod.get(period) ?? 0) + amount);

      if (exp.expenseCategory) {
        const catKey = exp.expenseCategory.name;
        const existing = bucket.byCategory.get(catKey);
        if (existing) {
          existing.amount += amount;
        } else {
          bucket.byCategory.set(catKey, { code: exp.expenseCategory.code, amount });
        }
      }

      if (exp.vendor) {
        bucket.byVendor.set(exp.vendor, (bucket.byVendor.get(exp.vendor) ?? 0) + amount);
      }
    }

    let resultCurrency = targetCurrency;
    let totalExpenses = 0;
    let expenseCount = 0;
    const byPeriod = new Map<string, number>();
    const byCategory = new Map<string, { code: string | null; amount: number }>();
    const byVendor = new Map<string, number>();

    const targetBucket = byCurrency.get(targetCurrency);
    if (targetBucket) {
      resultCurrency = targetCurrency;
      totalExpenses = targetBucket.total;
      expenseCount = targetBucket.count;
      for (const [p, v] of targetBucket.byPeriod) byPeriod.set(p, v);
      for (const [c, v] of targetBucket.byCategory) byCategory.set(c, v);
      for (const [vnd, v] of targetBucket.byVendor) byVendor.set(vnd, v);
    } else {
      for (const [cur, bucket] of byCurrency) {
        let rate = 1;
        if (cur !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
            rate = rateInfo.rate;
          } catch {
            rate = 1;
          }
        }
        totalExpenses += bucket.total * rate;
        expenseCount += bucket.count;
        for (const [p, v] of bucket.byPeriod) {
          byPeriod.set(p, (byPeriod.get(p) ?? 0) + v * rate);
        }
        for (const [c, v] of bucket.byCategory) {
          const existing = byCategory.get(c);
          if (existing) {
            existing.amount += v.amount * rate;
          } else {
            byCategory.set(c, { code: v.code, amount: v.amount * rate });
          }
        }
        for (const [vnd, v] of bucket.byVendor) {
          byVendor.set(vnd, (byVendor.get(vnd) ?? 0) + v * rate);
        }
      }
    }

    const byPeriodArr: PeriodPoint[] = Array.from(byPeriod.entries())
      .map(([period, amount]) => ({ period, start: '', end: '', amount, currency: resultCurrency }))
      .sort((a, b) => a.period.localeCompare(b.period));

    const byCategoryArr = Array.from(byCategory.entries())
      .map(([category, { code, amount }]) => ({ category, code, amount, currency: resultCurrency }))
      .sort((a, b) => b.amount - a.amount);

    const topVendors = Array.from(byVendor.entries())
      .map(([vendor, amount]) => ({ vendor, amount, currency: resultCurrency }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    return {
      currency: resultCurrency,
      totalExpenses,
      expenseCount,
      byPeriod: byPeriodArr,
      byCategory: byCategoryArr,
      topVendors,
    };
  }

  // ============ Gross Margin ============

  async getGrossMargin(
    organizationId: string,
    userId: string,
    dto: GrossMarginDto,
  ): Promise<GrossMarginResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();

    const revenue = await this.getRevenuePerformance(organizationId, userId, {
      from: dto.from,
      to: dto.to,
      currency: targetCurrency,
      groupBy: 'MONTH',
    });

    const financeEntity = await this.prisma.financeEntity.findFirst({
      where: { scope: 'ORGANIZATION', organizationId },
    });
    let cogs = 0;
    if (financeEntity) {
      const cogsExpenses = (await this.prisma.expense.findMany({
        where: {
          financeEntityId: financeEntity.id,
          expenseDate: { gte: from, lte: to },
          status: { in: ['APPROVED', 'PAID'] },
          expenseCategory: { name: { contains: 'COGS', mode: 'insensitive' } },
        },
      })) as Array<{ amount: number; currency: string }>;

      for (const exp of cogsExpenses) {
        let amount = toMajorUnits(exp.amount);
        if ((exp.currency ?? 'IDR').toUpperCase() !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(exp.currency, targetCurrency);
            amount *= rateInfo.rate;
          } catch {
            // use as-is
          }
        }
        cogs += amount;
      }
    }

    const grossMargin = revenue.totalRevenue - cogs;
    const grossMarginPercent = revenue.totalRevenue > 0 ? (grossMargin / revenue.totalRevenue) * 100 : 0;

    return {
      currency: targetCurrency,
      revenue: revenue.totalRevenue,
      cogs,
      grossMargin,
      grossMarginPercent,
    };
  }

  // ============ Accounts Receivable Aging ============

  async getAccountsReceivableAging(
    organizationId: string,
    userId: string,
    dto: AccountsReceivableAgingDto,
  ): Promise<AccountsReceivableAgingResult> {
    await this.verifyMembership(organizationId, userId);

    const asOf = dto.asOf ? parseDate(dto.asOf, 'asOf') : new Date();
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();

    const financeEntity = await this.prisma.financeEntity.findFirst({
      where: { scope: 'ORGANIZATION', organizationId },
    });
    if (!financeEntity) {
      return {
        currency: targetCurrency,
        asOf: asOf.toISOString(),
        totalOutstanding: 0,
        customerCount: 0,
        overdueAmount: 0,
        overdueCount: 0,
        buckets: [],
        details: [],
      };
    }

    const receivables = (await this.prisma.accountsReceivable.findMany({
      where: {
        financeEntityId: financeEntity.id,
        status: { in: ['OPEN', 'PARTIAL'] },
      },
      orderBy: { dueDate: 'asc' },
    })) as Array<{
      id: string;
      customerName: string;
      customerId: string | null;
      amount: number;
      outstandingAmount: number;
      currency: string;
      dueDate: Date | null;
      status: string;
    }>;

    const byCurrency = new Map<string, {
      totalOutstanding: number;
      customerCount: number;
      overdueAmount: number;
      overdueCount: number;
      buckets: Map<string, { customerCount: number; amount: number; overdueCount: number }>;
      details: Array<{
        id: string;
        customerName: string;
        customerId: string | null;
        amount: number;
        outstandingAmount: number;
        currency: string;
        dueDate: string | null;
        status: string;
        daysOverdue: number | null;
        agingBucket: string;
      }>;
    }>();

    for (const ar of receivables) {
      const cur = (ar.currency ?? 'IDR').toUpperCase();
      let bucket = byCurrency.get(cur);
      if (!bucket) {
        bucket = {
          totalOutstanding: 0,
          customerCount: 0,
          overdueAmount: 0,
          overdueCount: 0,
          buckets: new Map(),
          details: [],
        };
        byCurrency.set(cur, bucket);
      }

      const outstanding = toMajorUnits(ar.outstandingAmount);
      const amount = toMajorUnits(ar.amount);
      const dueDate = ar.dueDate;
      const daysOverdue = dueDate ? Math.floor((asOf.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)) : null;
      const isOverdue = daysOverdue != null && daysOverdue > 0;

      let agingBucket: string;
      if (daysOverdue == null) {
        agingBucket = 'NOT_DUE';
      } else if (daysOverdue <= 0) {
        agingBucket = 'CURRENT';
      } else if (daysOverdue <= 30) {
        agingBucket = '1_30';
      } else if (daysOverdue <= 60) {
        agingBucket = '31_60';
      } else if (daysOverdue <= 90) {
        agingBucket = '61_90';
      } else {
        agingBucket = '90_PLUS';
      }

      bucket.totalOutstanding += outstanding;
      bucket.customerCount += 1;
      bucket.buckets.set(agingBucket, {
        customerCount: (bucket.buckets.get(agingBucket)?.customerCount ?? 0) + 1,
        amount: (bucket.buckets.get(agingBucket)?.amount ?? 0) + outstanding,
        overdueCount: (bucket.buckets.get(agingBucket)?.overdueCount ?? 0) + (isOverdue ? 1 : 0),
      });

      if (isOverdue) {
        bucket.overdueAmount += outstanding;
        bucket.overdueCount += 1;
      }

      bucket.details.push({
        id: ar.id,
        customerName: ar.customerName,
        customerId: ar.customerId,
        amount,
        outstandingAmount: outstanding,
        currency: cur,
        dueDate: dueDate ? dueDate.toISOString() : null,
        status: ar.status,
        daysOverdue,
        agingBucket,
      });
    }

    let resultCurrency = targetCurrency;
    let totalOutstanding = 0;
    let customerCount = 0;
    let overdueAmount = 0;
    let overdueCount = 0;
    const buckets = new Map<string, { customerCount: number; amount: number; overdueCount: number }>();
    const allDetails: AccountsReceivableAgingResult['details'] = [];

    const targetBucket = byCurrency.get(targetCurrency);
    if (targetBucket) {
      resultCurrency = targetCurrency;
      totalOutstanding = targetBucket.totalOutstanding;
      customerCount = targetBucket.customerCount;
      overdueAmount = targetBucket.overdueAmount;
      overdueCount = targetBucket.overdueCount;
      for (const [k, v] of targetBucket.buckets) buckets.set(k, v);
      allDetails.push(...targetBucket.details);
    } else {
      for (const [cur, bucket] of byCurrency) {
        let rate = 1;
        if (cur !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
            rate = rateInfo.rate;
          } catch {
            rate = 1;
          }
        }
        totalOutstanding += bucket.totalOutstanding * rate;
        customerCount += bucket.customerCount;
        overdueAmount += bucket.overdueAmount * rate;
        overdueCount += bucket.overdueCount;
        for (const [k, v] of bucket.buckets) {
          const existing = buckets.get(k);
          if (existing) {
            existing.amount += v.amount * rate;
            existing.overdueCount += v.overdueCount;
          } else {
            buckets.set(k, {
              customerCount: v.customerCount,
              amount: v.amount * rate,
              overdueCount: v.overdueCount,
            });
          }
        }
        for (const d of bucket.details) {
          allDetails.push({
            ...d,
            amount: d.amount * rate,
            outstandingAmount: d.outstandingAmount * rate,
            currency: resultCurrency,
          });
        }
      }
    }

    const bucketsArr: ArAgingBucket[] = Array.from(buckets.entries())
      .map(([bucketName, { customerCount, amount, overdueCount }]) => ({
        bucket: bucketName,
        customerCount,
        amount,
        currency: resultCurrency,
        overdueCount,
      }))
      .sort((a, b) => {
        const order: Record<string, number> = {
          CURRENT: 0, '1_30': 1, '31_60': 2, '61_90': 3, '90_PLUS': 4, NOT_DUE: 5,
        };
        return (order[a.bucket] ?? 99) - (order[b.bucket] ?? 99);
      });

    allDetails.sort((a, b) => {
      const ad = a.daysOverdue ?? -1;
      const bd = b.daysOverdue ?? -1;
      return bd - ad;
    });

    return {
      currency: resultCurrency,
      asOf: asOf.toISOString(),
      totalOutstanding,
      customerCount,
      overdueAmount,
      overdueCount,
      buckets: bucketsArr,
      details: allDetails,
    };
  }

  // ============ Payment Collection Rate ============

  async getPaymentCollectionRate(
    organizationId: string,
    userId: string,
    dto: PaymentCollectionRateDto,
  ): Promise<PaymentCollectionRateResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const groupBy = 'MONTH';
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();

    const billingAccount = await this.prisma.billingAccount.findFirst({
      where: { organizationId },
    });
    if (!billingAccount) {
      return {
        currency: targetCurrency,
        totalInvoiced: 0,
        totalCollected: 0,
        collectionRate: 0,
        invoiceCount: 0,
        paidCount: 0,
        unpaidCount: 0,
        byPeriod: [],
      };
    }

    const invoices = (await this.prisma.invoice.findMany({
      where: {
        billingAccountId: billingAccount.id,
        createdAt: { gte: from, lte: to },
      },
      orderBy: { createdAt: 'asc' },
    })) as Array<{
      id: string;
      status: string;
      amount: number;
      currency: string;
      totalAmount: number;
      paidAt: Date | null;
      createdAt: Date;
    }>;

    const byCurrency = new Map<string, {
      invoiced: number;
      collected: number;
      count: number;
      paidCount: number;
      unpaidCount: number;
      byPeriod: Map<string, { invoiced: number; collected: number }>;
    }>();

    for (const inv of invoices) {
      const cur = (inv.currency ?? 'IDR').toUpperCase();
      let bucket = byCurrency.get(cur);
      if (!bucket) {
        bucket = {
          invoiced: 0,
          collected: 0,
          count: 0,
          paidCount: 0,
          unpaidCount: 0,
          byPeriod: new Map(),
        };
        byCurrency.set(cur, bucket);
      }

      const invoiced = toMajorUnits(inv.totalAmount);
      const period = periodLabel(inv.createdAt, groupBy);

      bucket.invoiced += invoiced;
      bucket.count += 1;
      if (inv.status === 'PAID') {
        bucket.collected += invoiced;
        bucket.paidCount += 1;
        const existing = bucket.byPeriod.get(period);
        if (existing) {
          existing.collected += invoiced;
        } else {
          bucket.byPeriod.set(period, { invoiced, collected: invoiced });
        }
      } else {
        bucket.unpaidCount += 1;
        const existing = bucket.byPeriod.get(period);
        if (existing) {
          existing.invoiced += invoiced;
        } else {
          bucket.byPeriod.set(period, { invoiced, collected: 0 });
        }
      }
    }

    let resultCurrency = targetCurrency;
    let totalInvoiced = 0;
    let totalCollected = 0;
    let invoiceCount = 0;
    let paidCount = 0;
    let unpaidCount = 0;
    const byPeriod = new Map<string, { invoiced: number; collected: number }>();

    const targetBucket = byCurrency.get(targetCurrency);
    if (targetBucket) {
      resultCurrency = targetCurrency;
      totalInvoiced = targetBucket.invoiced;
      totalCollected = targetBucket.collected;
      invoiceCount = targetBucket.count;
      paidCount = targetBucket.paidCount;
      unpaidCount = targetBucket.unpaidCount;
      for (const [p, v] of targetBucket.byPeriod) byPeriod.set(p, v);
    } else {
      for (const [cur, bucket] of byCurrency) {
        let rate = 1;
        if (cur !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
            rate = rateInfo.rate;
          } catch {
            rate = 1;
          }
        }
        totalInvoiced += bucket.invoiced * rate;
        totalCollected += bucket.collected * rate;
        invoiceCount += bucket.count;
        paidCount += bucket.paidCount;
        unpaidCount += bucket.unpaidCount;
        for (const [p, v] of bucket.byPeriod) {
          const existing = byPeriod.get(p);
          if (existing) {
            existing.invoiced += v.invoiced * rate;
            existing.collected += v.collected * rate;
          } else {
            byPeriod.set(p, { invoiced: v.invoiced * rate, collected: v.collected * rate });
          }
        }
      }
    }

    const collectionRate = invoiceCount > 0 ? paidCount / invoiceCount : 0;

    const byPeriodArr: PeriodPoint[] = Array.from(byPeriod.entries())
      .map(([period, { invoiced, collected }]) => ({
        period,
        start: '',
        end: '',
        amount: collected,
        currency: resultCurrency,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));

    return {
      currency: resultCurrency,
      totalInvoiced,
      totalCollected,
      collectionRate,
      invoiceCount,
      paidCount,
      unpaidCount,
      byPeriod: byPeriodArr,
    };
  }

  // ============ Subscription Revenue (MRR/ARR) ============

  async getSubscriptionRevenue(
    organizationId: string,
    userId: string,
    dto: SubscriptionRevenueDto,
  ): Promise<SubscriptionRevenueResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();

    const subscriptions = (await this.prisma.subscription.findMany({
      where: {
        organizationId,
        currentPeriodStart: { lte: to },
        OR: [
          { currentPeriodEnd: { gte: from } },
          { status: 'ACTIVE' },
        ],
      },
      orderBy: { createdAt: 'asc' },
    })) as Array<{
      id: string;
      plan: string;
      status: string;
      amount: number;
      currency: string;
      interval: string;
      currentPeriodStart: Date;
      currentPeriodEnd: Date;
      canceledAt: Date | null;
      createdAt: Date;
    }>;

    const byCurrency = new Map<string, {
      mrr: number;
      arr: number;
      activeCount: number;
      churnedCount: number;
      newCount: number;
      byPlan: Map<string, { amount: number; count: number }>;
      byPeriod: Map<string, number>;
    }>();

    for (const sub of subscriptions) {
      const cur = (sub.currency ?? 'IDR').toUpperCase();
      let bucket = byCurrency.get(cur);
      if (!bucket) {
        bucket = {
          mrr: 0,
          arr: 0,
          activeCount: 0,
          churnedCount: 0,
          newCount: 0,
          byPlan: new Map(),
          byPeriod: new Map(),
        };
        byCurrency.set(cur, bucket);
      }

      const amount = toMajorUnits(sub.amount);
      const interval = (sub.interval ?? 'MONTHLY') as string;

      if (sub.status === 'ACTIVE' && sub.currentPeriodEnd >= from && sub.currentPeriodStart <= to) {
        bucket.activeCount += 1;
        if (interval === 'YEARLY') {
          bucket.arr += amount;
          bucket.mrr += amount / 12;
        } else {
          bucket.mrr += amount;
          bucket.arr += amount * 12;
        }

        const planKey = sub.plan;
        const existing = bucket.byPlan.get(planKey);
        if (existing) {
          existing.amount += amount;
          existing.count += 1;
        } else {
          bucket.byPlan.set(planKey, { amount, count: 1 });
        }

        const period = periodLabel(sub.currentPeriodStart, 'MONTH');
        bucket.byPeriod.set(period, (bucket.byPeriod.get(period) ?? 0) + amount);
      }

      if (sub.status === 'CANCELLED' && sub.canceledAt && sub.canceledAt >= from && sub.canceledAt <= to) {
        bucket.churnedCount += 1;
      }

      if (sub.status === 'ACTIVE' && sub.createdAt >= from && sub.createdAt <= to) {
        bucket.newCount += 1;
      }
    }

    let resultCurrency = targetCurrency;
    let mrr = 0;
    let arr = 0;
    let activeCount = 0;
    let churnedCount = 0;
    let newCount = 0;
    const byPlan = new Map<string, { amount: number; count: number }>();
    const byPeriod = new Map<string, number>();

    const targetBucket = byCurrency.get(targetCurrency);
    if (targetBucket) {
      resultCurrency = targetCurrency;
      mrr = targetBucket.mrr;
      arr = targetBucket.arr;
      activeCount = targetBucket.activeCount;
      churnedCount = targetBucket.churnedCount;
      newCount = targetBucket.newCount;
      for (const [k, v] of targetBucket.byPlan) byPlan.set(k, v);
      for (const [p, v] of targetBucket.byPeriod) byPeriod.set(p, v);
    } else {
      for (const [cur, bucket] of byCurrency) {
        let rate = 1;
        if (cur !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
            rate = rateInfo.rate;
          } catch {
            rate = 1;
          }
        }
        mrr += bucket.mrr * rate;
        arr += bucket.arr * rate;
        activeCount += bucket.activeCount;
        churnedCount += bucket.churnedCount;
        newCount += bucket.newCount;
        for (const [k, v] of bucket.byPlan) {
          const existing = byPlan.get(k);
          if (existing) {
            existing.amount += v.amount * rate;
            existing.count += v.count;
          } else {
            byPlan.set(k, { amount: v.amount * rate, count: v.count });
          }
        }
        for (const [p, v] of bucket.byPeriod) {
          byPeriod.set(p, (byPeriod.get(p) ?? 0) + v * rate);
        }
      }
    }

    const churnRate = activeCount > 0 ? churnedCount / activeCount : 0;

    const byPlanArr = Array.from(byPlan.entries())
      .map(([plan, { amount, count }]) => ({ plan, amount, count, currency: resultCurrency }))
      .sort((a, b) => b.amount - a.amount);

    const byPeriodArr: PeriodPoint[] = Array.from(byPeriod.entries())
      .map(([period, amount]) => ({ period, start: '', end: '', amount, currency: resultCurrency }))
      .sort((a, b) => a.period.localeCompare(b.period));

    return {
      currency: resultCurrency,
      mrr,
      arr,
      activeSubscriptions: activeCount,
      churnedSubscriptions: churnedCount,
      newSubscriptions: newCount,
      churnRate,
      byPlan: byPlanArr,
      byPeriod: byPeriodArr,
    };
  }

  // ============ Customer Profitability ============

  async getCustomerProfitability(
    organizationId: string,
    userId: string,
    dto: CustomerProfitabilityDto,
  ): Promise<CustomerProfitabilityResult> {
    await this.verifyMembership(organizationId, userId);

    const from = dto.from ? parseDate(dto.from, 'from') : null;
    const to = dto.to ? parseDate(dto.to, 'to') : null;
    if (from && to && from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();
    const take = Math.min(Math.max(dto.take ?? 10, 1), 100);

    const billingAccount = await this.prisma.billingAccount.findFirst({
      where: { organizationId },
    });
    if (!billingAccount) {
      return {
        currency: targetCurrency,
        period: { from: from?.toISOString() ?? null, to: to?.toISOString() ?? null },
        customers: [],
      };
    }

    const where: Record<string, unknown> = { billingAccountId: billingAccount.id };
    const dateFilter: Record<string, unknown> = {};
    if (from) dateFilter.gte = from;
    if (to) dateFilter.lte = to;
    if (from || to) where.createdAt = dateFilter;

    const invoices = (await this.prisma.invoice.findMany({
      where,
      orderBy: { createdAt: 'asc' },
    })) as Array<{
      id: string;
      number: string;
      status: string;
      amount: number;
      currency: string;
      totalAmount: number;
      createdAt: Date;
      metadata: Record<string, unknown>;
    }>;

    const customerRevenue = new Map<string, { name: string; amount: number; currency: string; count: number }>();

    for (const inv of invoices) {
      if (inv.status !== 'PAID') continue;
      const cur = (inv.currency ?? 'IDR').toUpperCase();
      const metadata = inv.metadata as Record<string, unknown> | undefined;
      const customerName = String(metadata?.customerName ?? inv.number);
      const customerId = String(metadata?.customerId ?? '');
      const key = customerId || customerName;
      const amount = toMajorUnits(inv.totalAmount);

      const existing = customerRevenue.get(key);
      if (existing) {
        existing.amount += amount;
        existing.count += 1;
      } else {
        customerRevenue.set(key, { name: customerName, amount, currency: cur, count: 1 });
      }
    }

    const financeEntity = await this.prisma.financeEntity.findFirst({
      where: { scope: 'ORGANIZATION', organizationId },
    });
    let customerExpenses: Map<string, number> = new Map();
    if (financeEntity) {
      const eWhere: Record<string, unknown> = {
        financeEntityId: financeEntity.id,
        status: { in: ['APPROVED', 'PAID'] },
      };
      const eDateFilter: Record<string, unknown> = {};
      if (from) eDateFilter.gte = from;
      if (to) eDateFilter.lte = to;
      if (from || to) eWhere.expenseDate = eDateFilter;

      const expenses = (await this.prisma.expense.findMany({
        where: eWhere,
      })) as Array<{ amount: number; currency: string; vendor: string | null }>;

      for (const exp of expenses) {
        const key = exp.vendor ?? 'UNKNOWN';
        const amount = toMajorUnits(exp.amount);
        customerExpenses.set(key, (customerExpenses.get(key) ?? 0) + amount);
      }
    }

    const customers: CustomerProfitabilityResult['customers'] = [];

    for (const [key, { name, amount: revenue, currency: cur, count }] of customerRevenue) {
      let revenueInTarget = revenue;
      if (cur !== targetCurrency) {
        try {
          const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
          revenueInTarget = revenue * rateInfo.rate;
        } catch {
          // use as-is
        }
      }

      const expenses = customerExpenses.get(name) ?? 0;
      const profit = revenueInTarget - expenses;
      const marginPercent = revenueInTarget > 0 ? (profit / revenueInTarget) * 100 : 0;

      customers.push({
        customerId: key || null,
        customerName: name,
        revenue: revenueInTarget,
        expenses,
        profit,
        marginPercent,
        invoiceCount: count,
      });
    }

    customers.sort((a, b) => b.profit - a.profit);
    customers.length = Math.min(customers.length, take);

    return {
      currency: targetCurrency,
      period: { from: from?.toISOString() ?? null, to: to?.toISOString() ?? null },
      customers,
    };
  }

  // ============ Multi-Currency Report ============

  async getMultiCurrencyReport(
    organizationId: string,
    userId: string,
    dto: MultiCurrencyReportDto,
  ): Promise<MultiCurrencyReportResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const reportingCurrency = dto.reportingCurrency.toUpperCase();

    const revenue = await this.getRevenuePerformance(organizationId, userId, {
      from: dto.from,
      to: dto.to,
      currency: reportingCurrency,
      groupBy: 'MONTH',
    });

    const financeEntity = await this.prisma.financeEntity.findFirst({
      where: { scope: 'ORGANIZATION', organizationId },
    });
    let totalExpense = 0;
    const byCurrencyMap = new Map<string, {
      revenue: number;
      expense: number;
      rateToReporting: number;
    }>();

    if (financeEntity) {
      const expenses = (await this.prisma.expense.findMany({
        where: {
          financeEntityId: financeEntity.id,
          expenseDate: { gte: from, lte: to },
          status: { in: ['APPROVED', 'PAID'] },
        },
      })) as Array<{ amount: number; currency: string }>;

      for (const exp of expenses) {
        const cur = (exp.currency ?? 'IDR').toUpperCase();
        const amount = toMajorUnits(exp.amount);
        let rate = 1;
        if (cur !== reportingCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(cur, reportingCurrency);
            rate = rateInfo.rate;
          } catch {
            rate = 1;
          }
        }
        const existing = byCurrencyMap.get(cur);
        if (existing) {
          existing.expense += amount;
        } else {
          byCurrencyMap.set(cur, { revenue: 0, expense: amount, rateToReporting: rate });
        }
        totalExpense += amount * rate;
      }
    }

    // Build byCurrency from revenue (grouped by source currency bucket in service)
    // We need revenue by currency, not just aggregated. Re-query to get raw invoices grouped by currency.
    const billingAccount = await this.prisma.billingAccount.findFirst({
      where: { organizationId },
    });
    const revenueByCurrency = new Map<string, number>();
    if (billingAccount) {
      const rawInvoices = (await this.prisma.invoice.findMany({
        where: {
          billingAccountId: billingAccount.id,
          status: 'PAID',
          createdAt: { gte: from, lte: to },
        },
      })) as Array<{ amount: number; currency: string; totalAmount: number }>;

      for (const inv of rawInvoices) {
        const cur = (inv.currency ?? 'IDR').toUpperCase();
        const amount = toMajorUnits(inv.totalAmount);
        revenueByCurrency.set(cur, (revenueByCurrency.get(cur) ?? 0) + amount);
      }
    }

    const byCurrency: MultiCurrencyReportResult['byCurrency'] = [];
    let totalRevenue = 0;
    let totalNet = 0;

    const allCurrencies = new Set([...revenueByCurrency.keys(), ...byCurrencyMap.keys()]);
    for (const cur of allCurrencies) {
      const revenueAmount = revenueByCurrency.get(cur) ?? 0;
      const expenseEntry = byCurrencyMap.get(cur);
      const expenseAmount = expenseEntry?.expense ?? 0;
      let rate = 1;
      if (cur !== reportingCurrency) {
        try {
          const rateInfo = await this.exchangeRate.getRate(cur, reportingCurrency);
          rate = rateInfo.rate;
        } catch {
          rate = 1;
        }
      }
      const revenueInReporting = revenueAmount * rate;
      const expenseInReporting = expenseAmount * rate;
      totalRevenue += revenueInReporting;
      totalNet += revenueInReporting - expenseInReporting;

      byCurrency.push({
        currency: cur,
        revenue: revenueAmount,
        expense: expenseAmount,
        net: revenueAmount - expenseAmount,
        rateToReporting: rate,
        revenueInReporting,
        expenseInReporting,
        netInReporting: revenueInReporting - expenseInReporting,
      });
    }

    byCurrency.sort((a, b) => b.revenueInReporting - a.revenueInReporting);

    return {
      reportingCurrency,
      from: dto.from,
      to: dto.to,
      totalRevenue,
      totalExpense,
      totalNet,
      byCurrency,
    };
  }

  // ============ Financial Performance Summary ============

  async getFinancialPerformanceSummary(
    organizationId: string,
    userId: string,
    dto: FinancialPerformanceSummaryDto,
  ): Promise<FinancialPerformanceSummaryResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();

    const [revenueResult, expenseResult, arResult, subResult] = await Promise.all([
      this.getRevenuePerformance(organizationId, userId, { from: dto.from, to: dto.to, currency: targetCurrency, groupBy: 'MONTH' }),
      this.getExpensePerformance(organizationId, userId, { from: dto.from, to: dto.to, currency: targetCurrency, groupBy: 'MONTH' }),
      this.getAccountsReceivableAging(organizationId, userId, { asOf: dto.to, currency: targetCurrency }),
      this.getSubscriptionRevenue(organizationId, userId, { from: dto.from, to: dto.to, currency: targetCurrency }),
    ]);

    const financeEntity = await this.prisma.financeEntity.findFirst({
      where: { scope: 'ORGANIZATION', organizationId },
    });
    let apOutstanding = 0;
    let cashBalance = 0;
    if (financeEntity) {
      const payables = (await this.prisma.accountsPayable.findMany({
        where: {
          financeEntityId: financeEntity.id,
          status: { in: ['OPEN', 'PARTIAL'] },
        },
      })) as Array<{ amount: number; currency: string; outstandingAmount: number }>;
      for (const p of payables) {
        let amount = toMajorUnits(p.outstandingAmount);
        if ((p.currency ?? 'IDR').toUpperCase() !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(p.currency, targetCurrency);
            amount *= rateInfo.rate;
          } catch {
            // use as-is
          }
        }
        apOutstanding += amount;
      }

      const bankAccounts = (await this.prisma.bankAccount.findMany({
        where: { financeEntityId: financeEntity.id, isActive: true },
      })) as Array<{ balance: number; currency: string }>;
      for (const ba of bankAccounts) {
        let amount = toMajorUnits(ba.balance);
        if ((ba.currency ?? 'IDR').toUpperCase() !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(ba.currency, targetCurrency);
            amount *= rateInfo.rate;
          } catch {
            // use as-is
          }
        }
        cashBalance += amount;
      }
    }

    const netIncome = revenueResult.totalRevenue - expenseResult.totalExpenses;
    const grossMargin = revenueResult.totalRevenue - expenseResult.totalExpenses;
    const grossMarginPercent = revenueResult.totalRevenue > 0 ? (grossMargin / revenueResult.totalRevenue) * 100 : 0;

    return {
      currency: targetCurrency,
      from: dto.from,
      to: dto.to,
      revenue: revenueResult.totalRevenue,
      expense: expenseResult.totalExpenses,
      netIncome,
      grossMargin,
      grossMarginPercent,
      arOutstanding: arResult.totalOutstanding,
      apOutstanding,
      cashBalance,
      collectionRate: revenueResult.collectionRate,
      mrr: subResult.mrr,
      activeSubscriptions: subResult.activeSubscriptions,
    };
  }
}

