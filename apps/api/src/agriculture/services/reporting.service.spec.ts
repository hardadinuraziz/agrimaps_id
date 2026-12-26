import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportingService } from './reporting.service.js';

describe('ReportingService', () => {
  let service: ReportingService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      harvest: { findMany: vi.fn() },
      field: { findMany: vi.fn() },
      cropCycle: { findMany: vi.fn() },
      farmActivity: { findMany: vi.fn() },
      inventoryMovement: { findMany: vi.fn() },
      workOrder: { findMany: vi.fn() },
      farm: { findMany: vi.fn() },
      satelliteImagery: { findMany: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new ReportingService(prisma, access as never);
  });

  describe('generateReport', () => {
    it('generates a yield analysis report', async () => {
      prisma.harvest.findMany.mockResolvedValue([]);
      prisma.field.findMany.mockResolvedValue([]);
      prisma.cropCycle.findMany.mockResolvedValue([]);

      const result = await service.generateReport(
        {
          organizationId: 'org_1',
          type: 'yield_analysis',
          parameters: {},
        },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.type).toBe('yield_analysis');
      expect(result.summary.totalHarvests).toBe(0);
      expect(result.summary.totalFields).toBe(0);
      expect(result.summary.totalCropCycles).toBe(0);
    });

    it('generates a cost analysis report', async () => {
      prisma.farmActivity.findMany.mockResolvedValue([]);
      prisma.inventoryMovement.findMany.mockResolvedValue([]);
      prisma.workOrder.findMany.mockResolvedValue([]);

      const result = await service.generateReport(
        {
          organizationId: 'org_1',
          type: 'cost_analysis',
          parameters: {},
        },
        'user_1',
      );

      expect(result.type).toBe('cost_analysis');
      expect(result.summary.totalLaborCost).toBe(0);
      expect(result.summary.totalMaterialCost).toBe(0);
      expect(result.summary.totalCost).toBe(0);
    });

    it('generates a farm performance report', async () => {
      prisma.farm.findMany.mockResolvedValue([]);

      const result = await service.generateReport(
        {
          organizationId: 'org_1',
          type: 'farm_performance',
          parameters: {},
        },
        'user_1',
      );

      expect(result.type).toBe('farm_performance');
      expect(result.summary.totalFarms).toBe(0);
      expect(result.summary.totalFields).toBe(0);
    });

    it('generates a satellite summary report', async () => {
      prisma.satelliteImagery.findMany.mockResolvedValue([]);

      const result = await service.generateReport(
        {
          organizationId: 'org_1',
          type: 'satellite_summary',
          parameters: {},
        },
        'user_1',
      );

      expect(result.type).toBe('satellite_summary');
      expect(result.summary.totalObservations).toBe(0);
      expect(result.summary.avgNDVI).toBe(0);
    });

    it('generates a harvest summary report', async () => {
      prisma.harvest.findMany.mockResolvedValue([]);

      const result = await service.generateReport(
        {
          organizationId: 'org_1',
          type: 'harvest_summary',
          parameters: {},
        },
        'user_1',
      );

      expect(result.type).toBe('harvest_summary');
      expect(result.summary.totalHarvests).toBe(0);
      expect(result.summary.totalQuantity).toBe(0);
    });

    it('throws when report type is invalid', async () => {
      await expect(
        service.generateReport(
          { organizationId: 'org_1', type: 'invalid_type' as any },
          'user_1',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('listReports', () => {
    it('returns available report types', async () => {
      const result = await service.listReports('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.reportTypes).toHaveLength(5);
      expect(result.reportTypes).toContain('yield_analysis');
      expect(result.reportTypes).toContain('cost_analysis');
      expect(result.reportTypes).toContain('farm_performance');
      expect(result.reportTypes).toContain('satellite_summary');
      expect(result.reportTypes).toContain('harvest_summary');
    });
  });
});
