import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CropRecommendationService } from './crop-recommendation.service.js';

describe('CropRecommendationService', () => {
  let service: CropRecommendationService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      field: { findUnique: vi.fn(), findMany: vi.fn() },
      soilAnalysis: { findFirst: vi.fn() },
      cropVariety: { findMany: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new CropRecommendationService(prisma, access as never);
  });

  describe('recommendCrops', () => {
    it('returns crop recommendations based on soil analysis', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
        areaHectares: 10,
      });
      prisma.soilAnalysis.findFirst.mockResolvedValue({
        id: 'soil_1',
        sampleDate: new Date('2024-01-01'),
        phLevel: 6.5,
        nitrogen: 25,
        phosphorus: 15,
        potassium: 20,
        organicMatter: 3.5,
        moistureContent: 25,
      });
      prisma.cropVariety.findMany.mockResolvedValue([
        {
          id: 'variety_1',
          name: 'Rice',
          scientificName: 'Oryza sativa',
          season: 'Kharif',
          maturityDays: 120,
          optimalPhMin: 5.5,
          optimalPhMax: 6.5,
          waterRequirementMm: 1000,
          description: 'Rice variety',
          status: 'ACTIVE',
          category: { id: 'cat_1', name: 'Cereals' },
        },
        {
          id: 'variety_2',
          name: 'Wheat',
          scientificName: 'Triticum aestivum',
          season: 'Rabi',
          maturityDays: 110,
          optimalPhMin: 6.0,
          optimalPhMax: 7.5,
          waterRequirementMm: 450,
          description: 'Wheat variety',
          status: 'ACTIVE',
          category: { id: 'cat_1', name: 'Cereals' },
        },
      ]);

      const result = await service.recommendCrops('field_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.fieldId).toBe('field_1');
      expect(result.fieldName).toBe('North Field');
      expect(result.recommendedCrops.length).toBe(2);
      expect(result.recommendedCrops[0].suitabilityScore).toBeGreaterThan(0);
      expect(result.explanation).toContain('most suitable');
      expect(result.limitations.length).toBeGreaterThan(0);
    });

    it('throws NotFoundException when field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(service.recommendCrops('field_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('includes limitation when no soil analysis exists', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.soilAnalysis.findFirst.mockResolvedValue(null);
      prisma.cropVariety.findMany.mockResolvedValue([]);

      const result = await service.recommendCrops('field_1', 'user_1');

      expect(result.limitations.some((l) => l.includes('No soil analysis'))).toBe(true);
    });

    it('sorts recommendations by suitability score descending', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.soilAnalysis.findFirst.mockResolvedValue(null);
      prisma.cropVariety.findMany.mockResolvedValue([
        {
          id: 'variety_1', name: 'Crop A', scientificName: null,
          season: null, maturityDays: null, optimalPhMin: null,
          optimalPhMax: null, waterRequirementMm: null, description: null,
          status: 'ACTIVE', category: null,
        },
        {
          id: 'variety_2', name: 'Crop B', scientificName: null,
          season: null, maturityDays: null, optimalPhMin: null,
          optimalPhMax: null, waterRequirementMm: null, description: null,
          status: 'ACTIVE', category: null,
        },
      ]);

      const result = await service.recommendCrops('field_1', 'user_1');

      expect(result.recommendedCrops[0].suitabilityScore).toBeGreaterThanOrEqual(
        result.recommendedCrops[1].suitabilityScore,
      );
    });
  });

  describe('listRecommendations', () => {
    it('returns recommendations for all fields in an organization', async () => {
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'Field 1', farm: { organizationId: 'org_1' } },
      ]);
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'Field 1',
        farm: { organizationId: 'org_1' },
      });
      prisma.soilAnalysis.findFirst.mockResolvedValue(null);
      prisma.cropVariety.findMany.mockResolvedValue([]);

      const result = await service.listRecommendations('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.length).toBe(1);
    });
  });
});
