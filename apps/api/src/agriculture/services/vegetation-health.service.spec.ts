import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VegetationHealthService } from './vegetation-health.service.js';

describe('VegetationHealthService', () => {
  let service: VegetationHealthService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      field: { findUnique: vi.fn(), findMany: vi.fn() },
      satelliteImagery: { findMany: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new VegetationHealthService(prisma, access as never);
  });

  describe('assessField', () => {
    it('returns vegetation health assessment with satellite data', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.75,
          evi: 0.65,
          cloudCover: 10,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);

      const result = await service.assessField('field_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.fieldId).toBe('field_1');
      expect(result.fieldName).toBe('North Field');
      expect(result.ndvi).toBe(0.75);
      expect(result.healthScore).toBeGreaterThan(0);
      expect(result.healthLevel).toBeDefined();
      expect(result.trend).toBeDefined();
      expect(result.explanation).toContain('Vegetation health');
      expect(result.recommendations.length).toBeGreaterThan(0);
    });

    it('throws NotFoundException when field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(service.assessField('field_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws NotFoundException when no satellite observations exist', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.satelliteImagery.findMany.mockResolvedValue([]);

      await expect(service.assessField('field_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('includes limitations when NDVI is missing', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: null,
          evi: null,
          cloudCover: 5,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);

      const result = await service.assessField('field_1', 'user_1');

      expect(result.limitations.length).toBeGreaterThan(0);
      expect(result.limitations.some((l) => l.includes('NDVI'))).toBe(true);
    });
  });

  describe('listFieldAssessments', () => {
    it('returns assessments for all fields in an organization', async () => {
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'Field 1', farm: { organizationId: 'org_1' } },
        { id: 'field_2', name: 'Field 2', farm: { organizationId: 'org_1' } },
      ]);
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'Field 1',
        farm: { organizationId: 'org_1' },
      });
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.75,
          evi: 0.65,
          cloudCover: 10,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);

      const result = await service.listFieldAssessments('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.length).toBe(2);
    });

    it('filters by fieldId when provided', async () => {
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'Field 1', farm: { organizationId: 'org_1' } },
      ]);
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.75,
          evi: 0.65,
          cloudCover: 10,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);

      await service.listFieldAssessments('org_1', 'user_1', 'field_1');

      expect(prisma.field.findMany).toHaveBeenCalledWith({
        where: { id: 'field_1', farm: { organizationId: 'org_1' } },
        include: { farm: true },
      });
    });
  });
});
