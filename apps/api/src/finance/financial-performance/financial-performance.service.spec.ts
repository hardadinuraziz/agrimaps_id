import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { FinancialPerformanceService } from './financial-performance.service.js';

const ORG_ID = 'org_1';
const USER_ID = 'user_1';

function makeMockPrisma(overrides: Record<string, any> = {}): any {
  const base = {
    billingAccount: {
      findFirst: vi.fn(),
    },
    financeEntity: {
      findFirst: vi.fn(),
    },
    invoice: {
      findMany: vi.fn(),
    },
    expense: {
      findMany: vi.fn(),
    },
    accountsReceivable: {
      findMany: vi.fn(),
    },
    accountsPayable: {
      findMany: vi.fn(),
    },
    bankAccount: {
      findMany: vi.fn(),
    },
    subscription: {
      findMany: vi.fn(),
    },
  };
  return { ...base, ...overrides } as any;
}

function makeMockOrgAccess(): any {
  return {
    requireMembership: vi.fn().mockResolvedValue(undefined),
  } as any;
}

function makeMockExchangeRate(): any {
  return {
    getRate: vi.fn().mockResolvedValue({ rate: 1 }),
  } as any;
}

describe('FinancialPerformanceService', () => {
  let prisma: any;
  let orgAccess: any;
  let exchangeRate: any;
  let service: FinancialPerformanceService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    exchangeRate = makeMockExchangeRate();
    service = new FinancialPerformanceService(prisma, orgAccess, exchangeRate);
  });

  describe('getRevenuePerformance', () => {
    it('should return empty result when no billing account exists', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue(null);

      const result = await service.getRevenuePerformance(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.totalRevenue).toBe(0);
      expect(result.invoiceCount).toBe(0);
      expect(result.collectionRate).toBe(0);
      expect(orgAccess.requireMembership).toHaveBeenCalledWith(ORG_ID, USER_ID);
    });

    it('should calculate revenue from paid invoices in target currency', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          number: 'INV-001',
          status: 'PAID',
          amount: 100000,
          currency: 'IDR',
          taxAmount: 11000,
          totalAmount: 111000,
          paidAt: new Date('2024-01-15'),
          createdAt: new Date('2024-01-10'),
          metadata: { customerName: 'Customer A', customerId: 'cust_1', kind: 'INVOICE' },
        },
        {
          id: 'inv_2',
          number: 'INV-002',
          status: 'OPEN',
          amount: 50000,
          currency: 'IDR',
          taxAmount: 5500,
          totalAmount: 55500,
          paidAt: null,
          createdAt: new Date('2024-01-20'),
          metadata: { customerName: 'Customer B', customerId: 'cust_2', kind: 'INVOICE' },
        },
      ]);

      const result = await service.getRevenuePerformance(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.totalRevenue).toBe(1665); // (111000 + 55500) / 100, all invoices
      expect(result.invoiceCount).toBe(2);
      expect(result.paidInvoiceCount).toBe(1);
      expect(result.collectionRate).toBe(0.5);
      expect(result.currency).toBe('IDR');
    });

    it('should throw BadRequestException when from is after to', async () => {
      await expect(
        service.getRevenuePerformance(ORG_ID, USER_ID, {
          from: '2024-02-01',
          to: '2024-01-01',
          currency: 'IDR',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when from is missing', async () => {
      await expect(
        service.getRevenuePerformance(ORG_ID, USER_ID, {
          from: '',
          to: '2024-01-31',
          currency: 'IDR',
        } as any),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getExpensePerformance', () => {
    it('should return empty result when no finance entity exists', async () => {
      prisma.financeEntity.findFirst.mockResolvedValue(null);

      const result = await service.getExpensePerformance(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.totalExpenses).toBe(0);
      expect(result.expenseCount).toBe(0);
    });

    it('should calculate expenses by category', async () => {
      prisma.financeEntity.findFirst.mockResolvedValue({ id: 'fe_1' });
      prisma.expense.findMany.mockResolvedValue([
        {
          id: 'exp_1',
          amount: 5000000,
          currency: 'IDR',
          description: 'Office supplies',
          vendor: 'Vendor A',
          expenseDate: new Date('2024-01-10'),
          status: 'APPROVED',
          expenseCategory: { id: 'cat_1', name: 'Office Supplies', code: 'OFFICE' },
        },
        {
          id: 'exp_2',
          amount: 3000000,
          currency: 'IDR',
          description: 'Marketing',
          vendor: 'Vendor B',
          expenseDate: new Date('2024-01-15'),
          status: 'PAID',
          expenseCategory: { id: 'cat_2', name: 'Marketing', code: 'MKTG' },
        },
      ]);

      const result = await service.getExpensePerformance(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.totalExpenses).toBe(80000); // (5000000 + 3000000) / 100, PENDING excluded
      expect(result.expenseCount).toBe(2);
      expect(result.byCategory.length).toBe(2);
      expect(result.topVendors.length).toBe(2);
    });
  });

  describe('getGrossMargin', () => {
    it('should calculate gross margin from revenue and COGS', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          number: 'INV-001',
          status: 'PAID',
          amount: 20000000,
          currency: 'IDR',
          taxAmount: 2200000,
          totalAmount: 22200000,
          paidAt: new Date('2024-01-15'),
          createdAt: new Date('2024-01-10'),
          metadata: { customerName: 'Customer A', customerId: 'cust_1', kind: 'INVOICE' },
        },
      ]);
      prisma.financeEntity.findFirst.mockResolvedValue({ id: 'fe_1' });
      prisma.expense.findMany.mockResolvedValue([
        {
          id: 'exp_1',
          amount: 5000000,
          currency: 'IDR',
          expenseDate: new Date('2024-01-10'),
          status: 'APPROVED',
          expenseCategory: { name: 'COGS - Materials' },
        },
      ]);

      const result = await service.getGrossMargin(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.revenue).toBe(222000); // 22200000 / 100
      expect(result.cogs).toBe(50000); // 5000000 / 100
      expect(result.grossMargin).toBe(172000);
      expect(result.grossMarginPercent).toBeCloseTo(77.48, 1);
    });
  });

  describe('getAccountsReceivableAging', () => {
    it('should return empty result when no finance entity exists', async () => {
      prisma.financeEntity.findFirst.mockResolvedValue(null);

      const result = await service.getAccountsReceivableAging(ORG_ID, USER_ID, {
        asOf: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.totalOutstanding).toBe(0);
      expect(result.customerCount).toBe(0);
      expect(result.buckets).toEqual([]);
    });

    it('should age receivables into buckets', async () => {
      const asOf = new Date('2024-02-15');
      prisma.financeEntity.findFirst.mockResolvedValue({ id: 'fe_1' });
      prisma.accountsReceivable.findMany.mockResolvedValue([
        {
          id: 'ar_1',
          customerName: 'Customer A',
          customerId: 'cust_1',
          amount: 10000000,
          outstandingAmount: 10000000,
          currency: 'IDR',
          dueDate: new Date('2024-01-10'), // 36 days overdue as of 2024-02-15
          status: 'OPEN',
        },
        {
          id: 'ar_2',
          customerName: 'Customer B',
          customerId: 'cust_2',
          amount: 5000000,
          outstandingAmount: 5000000,
          currency: 'IDR',
          dueDate: new Date('2024-03-01'), // not due yet
          status: 'OPEN',
        },
      ]);

      const result = await service.getAccountsReceivableAging(ORG_ID, USER_ID, {
        asOf: '2024-02-15',
        currency: 'IDR',
      });

      expect(result.totalOutstanding).toBe(150000); // (10000000 + 5000000) / 100
      expect(result.customerCount).toBe(2);
      expect(result.buckets.length).toBeGreaterThan(0);
      const overdueBucket = result.buckets.find((b) => b.bucket === '31_60');
      expect(overdueBucket).toBeDefined();
      expect(overdueBucket?.amount).toBe(100000);
    });
  });

  describe('getPaymentCollectionRate', () => {
    it('should calculate collection rate from invoices', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          status: 'PAID',
          amount: 10000000,
          currency: 'IDR',
          totalAmount: 11100000,
          paidAt: new Date('2024-01-15'),
          createdAt: new Date('2024-01-10'),
        },
        {
          id: 'inv_2',
          status: 'OPEN',
          amount: 5000000,
          currency: 'IDR',
          totalAmount: 5550000,
          paidAt: null,
          createdAt: new Date('2024-01-20'),
        },
      ]);

      const result = await service.getPaymentCollectionRate(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.totalInvoiced).toBe(166500); // (11100000 + 5550000) / 100
      expect(result.totalCollected).toBe(111000); // 11100000 / 100
      expect(result.invoiceCount).toBe(2);
      expect(result.paidCount).toBe(1);
      expect(result.unpaidCount).toBe(1);
      expect(result.collectionRate).toBe(0.5);
    });
  });

  describe('getSubscriptionRevenue', () => {
    it('should calculate MRR/ARR from active subscriptions', async () => {
      prisma.subscription.findMany.mockResolvedValue([
        {
          id: 'sub_1',
          plan: 'PRO',
          status: 'ACTIVE',
          amount: 50000000,
          currency: 'IDR',
          interval: 'MONTHLY',
          currentPeriodStart: new Date('2024-01-01'),
          currentPeriodEnd: new Date('2024-02-01'),
          canceledAt: null,
          createdAt: new Date('2024-01-01'),
          organizationId: ORG_ID,
        },
        {
          id: 'sub_2',
          plan: 'ENTERPRISE',
          status: 'ACTIVE',
          amount: 120000000,
          currency: 'IDR',
          interval: 'YEARLY',
          currentPeriodStart: new Date('2024-01-01'),
          currentPeriodEnd: new Date('2025-01-01'),
          canceledAt: null,
          createdAt: new Date('2024-01-01'),
          organizationId: ORG_ID,
        },
      ]);

      const result = await service.getSubscriptionRevenue(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.activeSubscriptions).toBe(2);
      expect(result.mrr).toBe(500000 + 100000); // 50000000/100 + 120000000/100/12
      expect(result.arr).toBe(500000 * 12 + 1200000);
    });

    it('should count churned subscriptions', async () => {
      prisma.subscription.findMany.mockResolvedValue([
        {
          id: 'sub_1',
          plan: 'PRO',
          status: 'CANCELLED',
          amount: 50000000,
          currency: 'IDR',
          interval: 'MONTHLY',
          currentPeriodStart: new Date('2024-01-01'),
          currentPeriodEnd: new Date('2024-02-01'),
          canceledAt: new Date('2024-01-15'),
          createdAt: new Date('2023-12-01'),
          organizationId: ORG_ID,
        },
      ]);

      const result = await service.getSubscriptionRevenue(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.churnedSubscriptions).toBe(1);
      expect(result.churnRate).toBe(0);
    });
  });

  describe('getCustomerProfitability', () => {
    it('should return empty result when no billing account exists', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue(null);

      const result = await service.getCustomerProfitability(ORG_ID, USER_ID, {
        currency: 'IDR',
      });

      expect(result.customers).toEqual([]);
      expect(result.currency).toBe('IDR');
    });

    it('should calculate customer profitability from paid invoices', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          status: 'PAID',
          amount: 10000000,
          currency: 'IDR',
          totalAmount: 11100000,
          createdAt: new Date('2024-01-10'),
          metadata: { customerName: 'Customer A', customerId: 'cust_1' },
        },
        {
          id: 'inv_2',
          status: 'OPEN',
          amount: 5000000,
          currency: 'IDR',
          totalAmount: 5550000,
          createdAt: new Date('2024-01-15'),
          metadata: { customerName: 'Customer B', customerId: 'cust_2' },
        },
      ]);
      prisma.financeEntity.findFirst.mockResolvedValue({ id: 'fe_1' });
      prisma.expense.findMany.mockResolvedValue([]);

      const result = await service.getCustomerProfitability(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.customers.length).toBe(1);
      expect(result.customers[0].customerName).toBe('Customer A');
      expect(result.customers[0].revenue).toBe(111000);
      expect(result.customers[0].invoiceCount).toBe(1);
    });
  });

  describe('getMultiCurrencyReport', () => {
    it('should aggregate revenue and expense by currency', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          status: 'PAID',
          amount: 10000000,
          currency: 'IDR',
          totalAmount: 11100000,
          createdAt: new Date('2024-01-10'),
        },
        {
          id: 'inv_2',
          status: 'PAID',
          amount: 1000,
          currency: 'USD',
          totalAmount: 1110,
          createdAt: new Date('2024-01-15'),
        },
      ]);
      prisma.financeEntity.findFirst.mockResolvedValue({ id: 'fe_1' });
      prisma.expense.findMany.mockResolvedValue([
        {
          id: 'exp_1',
          amount: 5000000,
          currency: 'IDR',
          expenseDate: new Date('2024-01-10'),
          status: 'APPROVED',
        },
      ]);
      exchangeRate.getRate.mockResolvedValue({ rate: 15000 });

      const result = await service.getMultiCurrencyReport(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        reportingCurrency: 'IDR',
      });

      expect(result.reportingCurrency).toBe('IDR');
      expect(result.byCurrency.length).toBeGreaterThan(0);
      const idrEntry = result.byCurrency.find((b) => b.currency === 'IDR');
      expect(idrEntry).toBeDefined();
      expect(idrEntry?.revenue).toBe(111000);
    });
  });

  describe('getFinancialPerformanceSummary', () => {
    it('should return combined summary', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          status: 'PAID',
          amount: 10000000,
          currency: 'IDR',
          taxAmount: 1100000,
          totalAmount: 11100000,
          paidAt: new Date('2024-01-15'),
          createdAt: new Date('2024-01-10'),
          metadata: { customerName: 'Customer A', customerId: 'cust_1', kind: 'INVOICE' },
        },
      ]);
      prisma.financeEntity.findFirst.mockResolvedValue({ id: 'fe_1' });
      prisma.expense.findMany.mockResolvedValue([
        {
          id: 'exp_1',
          amount: 3000000,
          currency: 'IDR',
          expenseDate: new Date('2024-01-10'),
          status: 'APPROVED',
          expenseCategory: { name: 'COGS - Materials' },
        },
      ]);
      prisma.accountsReceivable.findMany.mockResolvedValue([
        {
          id: 'ar_1',
          customerName: 'Customer A',
          customerId: 'cust_1',
          amount: 5000000,
          outstandingAmount: 5000000,
          currency: 'IDR',
          dueDate: new Date('2024-02-01'),
          status: 'OPEN',
        },
      ]);
      prisma.accountsPayable.findMany.mockResolvedValue([]);
      prisma.bankAccount.findMany.mockResolvedValue([]);
      prisma.subscription.findMany.mockResolvedValue([]);

      const result = await service.getFinancialPerformanceSummary(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.currency).toBe('IDR');
      expect(result.revenue).toBe(111000);
      expect(result.expense).toBe(30000);
      expect(result.netIncome).toBe(81000);
      expect(result.arOutstanding).toBe(50000);
    });
  });

  describe('authorization', () => {
    it('should throw when organization membership is denied', async () => {
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));
      prisma.billingAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.getRevenuePerformance(ORG_ID, USER_ID, {
          from: '2024-01-01',
          to: '2024-01-31',
          currency: 'IDR',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
