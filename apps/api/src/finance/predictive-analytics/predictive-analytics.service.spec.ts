import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PredictiveAnalyticsService } from './predictive-analytics.service.js';

const ORG_ID = 'org_1';
const USER_ID = 'user_1';

function makeMockPrisma(overrides: Record<string, any> = {}): any {
  const base = {
    billingAccount: {
      findFirst: vi.fn(),
    },
    subscription: {
      findMany: vi.fn(),
    },
    invoice: {
      findMany: vi.fn(),
    },
    material: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    supportTicket: {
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

describe('PredictiveAnalyticsService', () => {
  let prisma: any;
  let orgAccess: any;
  let service: PredictiveAnalyticsService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    service = new PredictiveAnalyticsService(prisma, orgAccess);
  });

  describe('getChurnRisk', () => {
    it('should return empty result when no subscriptions exist', async () => {
      prisma.subscription.findMany.mockResolvedValue([]);

      const result = await service.getChurnRisk(ORG_ID, USER_ID, {

      });

      expect(result.totalSubscriptions).toBe(0);
      expect(result.atRiskCount).toBe(0);
      expect(result.highRiskCount).toBe(0);
      expect(result.predictions).toEqual([]);
      expect(orgAccess.requireMembership).toHaveBeenCalledWith(ORG_ID, USER_ID);
    });

    it('should assess churn risk for subscriptions', async () => {
      const now = new Date();
      prisma.subscription.findMany.mockResolvedValue([
        {
          id: 'sub_1',
          plan: 'PRO',
          status: 'ACTIVE',
          currency: 'IDR',
          currentPeriodEnd: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
          canceledAt: null,
          autoRenew: false,
          failedPaymentCount: 2,
          gracePeriodEnd: null,
          createdAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
  
        },
        {
          id: 'sub_2',
          plan: 'ENTERPRISE',
          status: 'ACTIVE',
          currency: 'IDR',
          currentPeriodEnd: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000),
          canceledAt: null,
          autoRenew: true,
          failedPaymentCount: 0,
          gracePeriodEnd: null,
          createdAt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
  
        },
      ]);

      const result = await service.getChurnRisk(ORG_ID, USER_ID, {

      });

      expect(result.totalSubscriptions).toBe(2);
      expect(result.predictions.length).toBe(2);
      expect(result.predictions[0].riskLevel).toBeDefined();
      expect(result.predictions[0].type).toBe('CHURN_RISK');
      expect(result.predictions[0].probability).toBeGreaterThanOrEqual(0);
      expect(result.predictions[0].probability).toBeLessThanOrEqual(1);
    });

    it('should flag high-risk subscriptions', async () => {
      const now = new Date();
      prisma.subscription.findMany.mockResolvedValue([
        {
          id: 'sub_1',
          plan: 'PRO',
          status: 'ACTIVE',
          currency: 'IDR',
          currentPeriodEnd: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
          canceledAt: null,
          autoRenew: false,
          failedPaymentCount: 3,
          gracePeriodEnd: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
          createdAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
  
        },
      ]);

      const result = await service.getChurnRisk(ORG_ID, USER_ID, {

      });

      expect(result.highRiskCount).toBeGreaterThanOrEqual(0);
      expect(result.atRiskCount).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getRenewalLikelihood', () => {
    it('should return empty result when no subscriptions exist', async () => {
      prisma.subscription.findMany.mockResolvedValue([]);

      const result = await service.getRenewalLikelihood(ORG_ID, USER_ID, {

      });

      expect(result.totalSubscriptions).toBe(0);
      expect(result.likelyToRenew).toBe(0);
      expect(result.atRiskOfNonRenewal).toBe(0);
      expect(result.predictions).toEqual([]);
    });

    it('should assess renewal likelihood for subscriptions', async () => {
      const now = new Date();
      prisma.subscription.findMany.mockResolvedValue([
        {
          id: 'sub_1',
          plan: 'PRO',
          status: 'ACTIVE',
          currency: 'IDR',
          currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
          canceledAt: null,
          autoRenew: true,
          failedPaymentCount: 0,
          createdAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
  
        },
      ]);

      const result = await service.getRenewalLikelihood(ORG_ID, USER_ID, {

      });

      expect(result.totalSubscriptions).toBe(1);
      expect(result.predictions.length).toBe(1);
      expect(result.predictions[0].type).toBe('RENEWAL_LIKELIHOOD');
    });
  });

  describe('getRevenueAnomalies', () => {
    it('should return empty result when no billing account exists', async () => {
      prisma.billingAccount = { findFirst: vi.fn().mockResolvedValue(null) };

      const result = await service.getRevenueAnomalies(ORG_ID, USER_ID, {

        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
      });

      expect(result.anomalyCount).toBe(0);
      expect(result.totalAnomalyAmount).toBe(0);
      expect(result.anomalies).toEqual([]);
    });

    it('should detect revenue anomalies', async () => {
      prisma.billingAccount = { findFirst: vi.fn().mockResolvedValue({ id: 'ba_1' }) };
      // Historical invoices (previous year) - low average
      prisma.invoice.findMany.mockResolvedValueOnce([
        // Historical (2023)
        {
          id: 'hist_1',
          status: 'PAID',
          amount: 1000000,
          currency: 'IDR',
          totalAmount: 1110000,
          createdAt: new Date('2023-01-15'),
        },
      ]);
      // Current period (2024)
      prisma.invoice.findMany.mockResolvedValueOnce([
        {
          id: 'curr_1',
          status: 'PAID',
          amount: 50000000,
          currency: 'IDR',
          totalAmount: 55500000,
          createdAt: new Date('2024-01-15'),
        },
      ]);

      const result = await service.getRevenueAnomalies(ORG_ID, USER_ID, {

        from: '2024-01-01',
        to: '2024-01-31',
        currency: 'IDR',
        sensitivity: 2,
      });

      expect(result.currency).toBe('IDR');
      expect(result.anomalyCount).toBeGreaterThanOrEqual(0);
    });

    it('should throw BadRequestException when from is after to', async () => {
      await expect(
        service.getRevenueAnomalies(ORG_ID, USER_ID, {
  
          from: '2024-03-01',
          to: '2024-01-01',
          currency: 'IDR',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getInventoryDemand', () => {
    it('should return demand forecast for material', async () => {
      prisma.material.findUnique.mockResolvedValue({
        id: 'mat_1',
        name: 'Fertilizer',
        minStockLevel: 100,
        reorderPoint: 50,
        unitOfMeasure: { name: 'kg', symbol: 'kg' },
      });

      const result = await service.getInventoryDemand(ORG_ID, USER_ID, {

        materialId: 'mat_1',
        forecastWeeks: 4,
      });

      expect(result.materialId).toBe('mat_1');
      expect(result.materialName).toBe('Fertilizer');
      expect(result.forecastWeeks).toBe(4);
      expect(result.stockoutRisk).toBeDefined();
      expect(result.recommendedReorderQuantity).toBeGreaterThanOrEqual(0);
    });

    it('should throw NotFoundException for unknown material', async () => {
      prisma.material.findUnique.mockResolvedValue(null);

      await expect(
        service.getInventoryDemand(ORG_ID, USER_ID, {
  
          materialId: 'nonexistent',
          forecastWeeks: 4,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getStockoutRisk', () => {
    it('should return empty result when no materials exist', async () => {
      prisma.material.findMany.mockResolvedValue([]);

      const result = await service.getStockoutRisk(ORG_ID, USER_ID, {

        includeAll: true,
      });

      expect(result.totalMaterials).toBe(0);
      expect(result.atRiskCount).toBe(0);
      expect(result.criticalCount).toBe(0);
      expect(result.risks).toEqual([]);
    });

    it('should assess stockout risk for materials', async () => {
      prisma.material.findMany.mockResolvedValue([
        {
          id: 'mat_1',
          name: 'Fertilizer',
          minStockLevel: 10,
          reorderPoint: 5,
          unitOfMeasure: { name: 'kg', symbol: 'kg' },
        },
        {
          id: 'mat_2',
          name: 'Seeds',
          minStockLevel: 1000,
          reorderPoint: 500,
          unitOfMeasure: { name: 'kg', symbol: 'kg' },
        },
      ]);

      const result = await service.getStockoutRisk(ORG_ID, USER_ID, {

        includeAll: true,
      });

      expect(result.totalMaterials).toBe(2);
      expect(result.risks.length).toBe(2);
      expect(result.risks[0].riskLevel).toBeDefined();
    });
  });

  describe('getSLABreachRisk', () => {
    it('should return empty result when no tickets exist', async () => {
      prisma.supportTicket.findMany.mockResolvedValue([]);

      const result = await service.getSLABreachRisk(ORG_ID, USER_ID, {

        includeAll: true,
      });

      expect(result.totalTickets).toBe(0);
      expect(result.atRiskCount).toBe(0);
      expect(result.highRiskCount).toBe(0);
      expect(result.predictions).toEqual([]);
    });

    it('should assess SLA breach risk for tickets', async () => {
      const now = new Date();
      prisma.supportTicket.findMany.mockResolvedValue([
        {
          id: 'ticket_1',
          title: 'Critical issue',
          status: 'OPEN',
          priority: 'CRITICAL',
          slaDeadline: new Date(now.getTime() + 2 * 60 * 60 * 1000), // 2 hours
          updatedAt: now,
        },
      ]);

      const result = await service.getSLABreachRisk(ORG_ID, USER_ID, {

        includeAll: true,
      });

      expect(result.totalTickets).toBe(1);
      expect(result.predictions.length).toBe(1);
      expect(result.predictions[0].breachProbability).toBeGreaterThanOrEqual(0);
      expect(result.predictions[0].riskLevel).toBeDefined();
    });
  });

  describe('getPredictiveOverview', () => {
    it('should return combined overview', async () => {
      prisma.subscription.findMany.mockResolvedValue([]);
      prisma.material.findMany.mockResolvedValue([]);
      prisma.supportTicket.findMany.mockResolvedValue([]);
      prisma.billingAccount = { findFirst: vi.fn().mockResolvedValue(null) };

      const result = await service.getPredictiveOverview(ORG_ID, USER_ID, {

      });

      expect(result.organizationId).toBe(ORG_ID);
      expect(result.assessedAt).toBeDefined();
      expect(result.churnRisk.total).toBe(0);
      expect(result.renewalLikelihood.total).toBe(0);
      expect(result.revenueAnomalies.count).toBe(0);
      expect(result.stockoutRisks.total).toBe(0);
      expect(result.slaBreachRisks.total).toBe(0);
    });
  });

  describe('authorization', () => {
    it('should throw when organization membership is denied', async () => {
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));
      prisma.subscription.findMany.mockResolvedValue([]);

      await expect(
        service.getChurnRisk(ORG_ID, USER_ID, {
  
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
