import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FarmProductivityService } from './farm-productivity.service.js';

describe('FarmProductivityService', () => {
  let service: FarmProductivityService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      farm: { findUnique: vi.fn(), findMany: vi.fn() },
      field: { findUnique: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new FarmProductivityService(prisma, access as never);
  });

  describe('getFarmProductivity', () => {
    it('returns productivity metrics for a farm', async () => {
      prisma.farm.findUnique.mockResolvedValue({
        id: 'farm_1',
        name: 'North Farm',
        organizationId: 'org_1',
        areaHectares: 50,
        fields: [
          {
            id: 'field_1',
            name: 'Field 1',
            farmActivities: [
              { id: 'act_1', category: 'PLANTING', activityDate: new Date('2024-01-15'), laborCost: 100, fieldId: 'field_1' },
              { id: 'act_2', category: 'IRRIGATION', activityDate: new Date('2024-01-16'), laborCost: 50, fieldId: 'field_1' },
            ],
            cropCycles: [
              {
                id: 'cycle_1',
                status: 'GROWING',
                lifecycleStage: 'VEGETATIVE_GROWTH',
                harvests: [{ id: 'harv_1', yieldKg: 1000, acceptedQuantity: 950 }],
              },
              {
                id: 'cycle_2',
                status: 'COMPLETED',
                lifecycleStage: 'HARVEST',
                harvests: [{ id: 'harv_2', yieldKg: 800, acceptedQuantity: 780 }],
              },
            ],
          },
        ],
        farmActivities: [
          { id: 'act_1', category: 'PLANTING', activityDate: new Date('2024-01-15'), laborCost: 100, fieldId: 'field_1' },
          { id: 'act_2', category: 'IRRIGATION', activityDate: new Date('2024-01-16'), laborCost: 50, fieldId: 'field_1' },
        ],
        harvests: [
          { id: 'harv_1', yieldKg: 1000, acceptedQuantity: 950 },
          { id: 'harv_2', yieldKg: 800, acceptedQuantity: 780 },
        ],
      });

      const result = await service.getFarmProductivity('farm_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.farmId).toBe('farm_1');
      expect(result.farmName).toBe('North Farm');
      expect(result.totalAreaHectares).toBe(50);
      expect(result.fieldCount).toBe(1);
      expect(result.activeCropCycles).toBe(1);
      expect(result.completedCropCycles).toBe(1);
      expect(result.totalHarvestKg).toBe(1800);
      expect(result.activityCount).toBe(2);
    });

    it('throws NotFoundException when farm does not exist', async () => {
      prisma.farm.findUnique.mockResolvedValue(null);

      await expect(service.getFarmProductivity('farm_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('handles farm with no fields', async () => {
      prisma.farm.findUnique.mockResolvedValue({
        id: 'farm_1',
        name: 'Empty Farm',
        organizationId: 'org_1',
        areaHectares: 0,
        fields: [],
        farmActivities: [],
        harvests: [],
      });

      const result = await service.getFarmProductivity('farm_1', 'user_1');

      expect(result.totalAreaHectares).toBeNull();
      expect(result.fieldCount).toBe(0);
      expect(result.totalHarvestKg).toBeNull();
      expect(result.activityCount).toBe(0);
    });
  });

  describe('getFieldProductivity', () => {
    it('returns productivity metrics for a field', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        fieldCode: 'NF-001',
        cropType: 'Rice',
        farm: { organizationId: 'org_1' },
        areaHectares: 10,
        status: 'ACTIVE',
        cropCycles: [
          {
            id: 'cycle_1',
            name: 'Rice Cycle 2024',
            status: 'GROWING',
            plantingDate: new Date('2024-01-01'),
            expectedHarvest: new Date('2024-06-01'),
            actualHarvest: null,
            areaHectares: 10,
            expectedYield: 5000,
            harvests: [],
          },
        ],
        farmActivities: [
          { id: 'act_1', category: 'PLANTING', activityDate: new Date('2024-01-15') },
        ],
        soilAnalyses: [
          { id: 'soil_1', sampleDate: new Date('2024-01-01') },
        ],
      });

      const result = await service.getFieldProductivity('field_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.fieldId).toBe('field_1');
      expect(result.fieldName).toBe('North Field');
      expect(result.fieldCode).toBe('NF-001');
      expect(result.areaHectares).toBe(10);
      expect(result.cropCycles.length).toBe(1);
      expect(result.soilAnalysisCount).toBe(1);
      expect(result.activityCount).toBe(1);
    });

    it('throws NotFoundException when field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(service.getFieldProductivity('field_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getOrganizationProductivity', () => {
    it('returns organization productivity summary', async () => {
      prisma.farm.findMany.mockResolvedValue([
        {
          id: 'farm_1',
          name: 'North Farm',
          organizationId: 'org_1',
          areaHectares: 50,
          fields: [
            {
              id: 'field_1',
              name: 'Field 1',
              cropCycles: [
                { status: 'GROWING', harvests: [{ yieldKg: 1000 }] },
                { status: 'COMPLETED', harvests: [{ yieldKg: 800 }] },
              ],
            },
          ],
          farmActivities: [
            { laborCost: 100 },
          ],
          harvests: [{ yieldKg: 1800, acceptedQuantity: 1700 }],
        },
      ]);

      const result = await service.getOrganizationProductivity('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.organizationId).toBe('org_1');
      expect(result.farmCount).toBe(1);
      expect(result.fieldCount).toBe(1);
      expect(result.totalAreaHectares).toBe(50);
      expect(result.totalHarvestKg).toBe(1800);
      expect(result.farms.length).toBe(1);
      expect(result.generatedAt).toBeInstanceOf(Date);
    });

    it('returns empty summary for organization with no farms', async () => {
      prisma.farm.findMany.mockResolvedValue([]);

      const result = await service.getOrganizationProductivity('org_1', 'user_1');

      expect(result.farmCount).toBe(0);
      expect(result.fieldCount).toBe(0);
      expect(result.totalAreaHectares).toBeNull();
      expect(result.farms.length).toBe(0);
    });
  });
});
