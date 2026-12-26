import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RevenueForecastingService } from './revenue-forecasting.service.js';

const ORG_ID = 'org_1';
const USER_ID = 'user_1';

function makeMockPrisma(overrides: Record<string, any> = {}): any {
  const base = {
    billingAccount: {
      findFirst: vi.fn(),
    },
    invoice: {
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

describe('RevenueForecastingService', () => {
  let prisma: any;
  let orgAccess: any;
  let exchangeRate: any;
  let service: RevenueForecastingService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    exchangeRate = makeMockExchangeRate();
    service = new RevenueForecastingService(prisma, orgAccess, exchangeRate);
  });

  describe('createRevenueForecast', () => {
    it('should return empty forecast when no billing account exists', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue(null);

      const result = await service.createRevenueForecast(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-03-31',
        method: 'MOVING_AVERAGE',
        scenario: 'MODERATE',
        currency: 'IDR',
        groupBy: 'MONTH',
      });

      expect(result.totalForecast).toBe(0);
      expect(result.totalActual).toBe(0);
      expect(result.currency).toBe('IDR');
      expect(result.periods.length).toBe(3);
      expect(orgAccess.requireMembership).toHaveBeenCalledWith(ORG_ID, USER_ID);
    });

    it('should generate moving average forecast from historical invoices', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          status: 'PAID',
          amount: 10000000,
          currency: 'IDR',
          totalAmount: 11100000,
          createdAt: new Date('2024-01-15'),
        },
        {
          id: 'inv_2',
          status: 'PAID',
          amount: 20000000,
          currency: 'IDR',
          totalAmount: 22200000,
          createdAt: new Date('2024-02-15'),
        },
        {
          id: 'inv_3',
          status: 'PAID',
          amount: 15000000,
          currency: 'IDR',
          totalAmount: 16650000,
          createdAt: new Date('2024-03-15'),
        },
      ]);

      const result = await service.createRevenueForecast(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-03-31',
        method: 'MOVING_AVERAGE',
        scenario: 'MODERATE',
        currency: 'IDR',
        groupBy: 'MONTH',
      });

      expect(result.currency).toBe('IDR');
      expect(result.totalForecast).toBeGreaterThan(0);
      expect(result.periods.length).toBe(3);
      expect(result.periods[0].forecastAmount).toBe(result.periods[1].forecastAmount);
      expect(orgAccess.requireMembership).toHaveBeenCalledWith(ORG_ID, USER_ID);
    });

    it('should throw BadRequestException when from is after to', async () => {
      await expect(
        service.createRevenueForecast(ORG_ID, USER_ID, {
        from: '2024-03-01',
        to: '2024-01-01',
        currency: 'IDR',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should apply scenario multiplier to forecast', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          status: 'PAID',
          amount: 10000000,
          currency: 'IDR',
          totalAmount: 11100000,
          createdAt: new Date('2024-01-15'),
        },
      ]);

      const conservative = await service.createRevenueForecast(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        method: 'MOVING_AVERAGE',
        scenario: 'CONSERVATIVE',
        currency: 'IDR',
        groupBy: 'MONTH',
      });
      const optimistic = await service.createRevenueForecast(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        method: 'MOVING_AVERAGE',
        scenario: 'OPTIMISTIC',
        currency: 'IDR',
        groupBy: 'MONTH',
      });

      expect(optimistic.totalForecast).toBeGreaterThan(conservative.totalForecast);
    });
  });

  describe('listRevenueForecasts', () => {
    it('should return forecast list', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([]);

      const result = await service.listRevenueForecasts(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.total).toBeGreaterThanOrEqual(0);
      expect(Array.isArray(result.items)).toBe(true);
    });
  });

  describe('getRevenueForecast', () => {
    it('should throw NotFoundException for invalid forecast ID', async () => {
      await expect(
        service.getRevenueForecast(ORG_ID, USER_ID, 'invalid_id'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return a forecast for valid ID format', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([]);

      const result = await service.getRevenueForecast(ORG_ID, USER_ID, 'forecast_org_1_1234567890');
      expect(result.organizationId).toBe(ORG_ID);
      expect(result.currency).toBe('IDR');
    });
  });

  describe('recordForecastAccuracy', () => {
    it('should record accuracy metrics', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([]);

      const forecast = await service.createRevenueForecast(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      const accuracy = await service.recordForecastAccuracy(ORG_ID, USER_ID, {
        forecastId: forecast.id,
        actualRevenue: 100000,
        measuredAt: '2024-02-01T00:00:00Z',
      });

      expect(accuracy.forecastId).toBe(forecast.id);
      expect(accuracy.forecastAmount).toBe(forecast.totalForecast);
      expect(accuracy.actualAmount).toBe(100000);
      expect(accuracy.measuredAt).toBe('2024-02-01T00:00:00Z');
    });
  });

  describe('getSubscriptionForecast', () => {
    it('should project MRR/ARR from active subscriptions', async () => {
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
          createdAt: new Date('2024-01-01'),
          organizationId: ORG_ID,
        },
      ]);

      const result = await service.getSubscriptionForecast(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
        includeChurn: false,
      });

      expect(result.currency).toBe('IDR');
      expect(result.activeSubscriptions).toBe(2);
      expect(result.projectedMrr).toBe(500000 + 100000);
      expect(result.projectedArr).toBe(500000 * 12 + 1200000);
      expect(result.byPeriod.length).toBeGreaterThan(0);
    });

    it('should apply churn rate when enabled', async () => {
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
          createdAt: new Date('2024-01-01'),
          organizationId: ORG_ID,
        },
      ]);

      const result = await service.getSubscriptionForecast(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
        includeChurn: true,
        churnRate: 0.1,
      });

      expect(result.projectedChurned).toBe(0); // Math.round(1 * 0.1) = 0
      expect(result.netRetentionRate).toBe(100); // (1-0)/1 * 100
    });

    it('should throw BadRequestException when from is after to', async () => {
      await expect(
        service.getSubscriptionForecast(ORG_ID, USER_ID, {
        from: '2024-03-01',
        to: '2024-01-01',
        currency: 'IDR',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getActualVsForecast', () => {
    it('should compare actual vs forecast revenue', async () => {
      prisma.billingAccount.findFirst.mockResolvedValue({ id: 'ba_1' });
      prisma.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          status: 'PAID',
          amount: 10000000,
          currency: 'IDR',
          totalAmount: 11100000,
          createdAt: new Date('2024-01-15'),
        },
      ]);

      const result = await service.getActualVsForecast(ORG_ID, USER_ID, {
        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.currency).toBe('IDR');
      expect(result.totalActual).toBe(111000);
      expect(result.byPeriod.length).toBeGreaterThan(0);
      expect(result.accuracyPercent).toBeGreaterThanOrEqual(0);
    });
  });

  describe('authorization', () => {
    it('should throw when organization membership is denied', async () => {
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));
      prisma.billingAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.createRevenueForecast(ORG_ID, USER_ID, {
          from: '2024-01-01',
          to: '2024-01-31',
          currency: 'IDR',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
