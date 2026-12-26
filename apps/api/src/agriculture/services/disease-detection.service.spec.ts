import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DiseaseDetectionService } from './disease-detection.service.js';

describe('DiseaseDetectionService', () => {
  let service: DiseaseDetectionService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      field: { findUnique: vi.fn(), findMany: vi.fn() },
      cropCycle: { findFirst: vi.fn() },
      satelliteImagery: { findMany: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new DiseaseDetectionService(prisma, access as never);
  });

  describe('assessDiseaseRisk', () => {
    it('returns disease risk assessment with satellite data', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.cropCycle.findFirst.mockResolvedValue({
        id: 'cycle_1',
        lifecycleStage: 'VEGETATIVE_GROWTH',
      });
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.25,
          cloudCover: 10,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);

      const result = await service.assessDiseaseRisk('field_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.fieldId).toBe('field_1');
      expect(result.fieldName).toBe('North Field');
      expect(result.diseaseRisk).toBeDefined();
      expect(result.riskScore).toBeGreaterThan(0);
      expect(result.riskScore).toBeLessThanOrEqual(100);
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      expect(result.detectedConditions.length).toBeGreaterThan(0);
      expect(result.explanation).toContain('Disease risk assessment');
      expect(result.limitations.length).toBeGreaterThan(0);
      expect(result.recommendations.length).toBeGreaterThan(0);
    });

    it('throws NotFoundException when field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(service.assessDiseaseRisk('field_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('classifies LOW risk when NDVI is healthy', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.cropCycle.findFirst.mockResolvedValue(null);
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.8,
          cloudCover: 5,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);

      const result = await service.assessDiseaseRisk('field_1', 'user_1');

      expect(result.diseaseRisk).toBe('LOW');
    });
  });

  describe('listDiseaseAssessments', () => {
    it('returns assessments for all fields in an organization', async () => {
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'Field 1', farm: { organizationId: 'org_1' } },
      ]);
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'Field 1',
        farm: { organizationId: 'org_1' },
      });
      prisma.cropCycle.findFirst.mockResolvedValue(null);
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.75,
          cloudCover: 5,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);

      const result = await service.listDiseaseAssessments('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.length).toBe(1);
    });
  });
});
