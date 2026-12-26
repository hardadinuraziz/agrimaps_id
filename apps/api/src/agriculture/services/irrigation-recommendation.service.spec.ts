import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IrrigationRecommendationService } from './irrigation-recommendation.service.js';

describe('IrrigationRecommendationService', () => {
  let service: IrrigationRecommendationService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      field: { findUnique: vi.fn(), findMany: vi.fn() },
      cropCycle: { findFirst: vi.fn() },
      soilAnalysis: { findFirst: vi.fn() },
      satelliteImagery: { findMany: vi.fn() },
      integration: { findFirst: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new IrrigationRecommendationService(prisma, access as never);
  });

  describe('recommendIrrigation', () => {
    it('returns irrigation recommendation with soil and weather data', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.cropCycle.findFirst.mockResolvedValue({
        id: 'cycle_1',
        lifecycleStage: 'VEGETATIVE_GROWTH',
      });
      prisma.soilAnalysis.findFirst.mockResolvedValue({
        id: 'soil_1',
        sampleDate: new Date('2024-01-01'),
        moistureContent: 15,
      });
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.4,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);
      prisma.integration.findFirst.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        type: 'WEATHER',
        provider: 'WeatherAPI',
        status: 'CONNECTED',
      });

      const result = await service.recommendIrrigation('field_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.fieldId).toBe('field_1');
      expect(result.fieldName).toBe('North Field');
      expect(result.urgency).toBeDefined();
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      expect(result.soilMoisture).toBe(15);
      expect(result.weatherForecast.source).toBe('WeatherAPI');
      expect(result.explanation).toContain('Irrigation urgency');
      expect(result.limitations.length).toBeGreaterThan(0);
      expect(result.recommendations.length).toBeGreaterThan(0);
    });

    it('throws NotFoundException when field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(service.recommendIrrigation('field_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('returns NONE urgency when conditions are good', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.cropCycle.findFirst.mockResolvedValue(null);
      prisma.soilAnalysis.findFirst.mockResolvedValue({
        moistureContent: 35,
      });
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.8,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);
      prisma.integration.findFirst.mockResolvedValue(null);

      const result = await service.recommendIrrigation('field_1', 'user_1');

      expect(result.urgency).toBe('NONE');
    });
  });

  describe('listIrrigationRecommendations', () => {
    it('returns recommendations for all fields in an organization', async () => {
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'Field 1', farm: { organizationId: 'org_1' } },
      ]);
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'Field 1',
        farm: { organizationId: 'org_1' },
      });
      prisma.cropCycle.findFirst.mockResolvedValue(null);
      prisma.soilAnalysis.findFirst.mockResolvedValue({
        moistureContent: 35,
      });
      prisma.satelliteImagery.findMany.mockResolvedValue([
        {
          id: 'obs_1',
          captureDate: new Date('2024-01-15'),
          ndvi: 0.8,
          source: 'Sentinel-2',
          status: 'READY',
        },
      ]);
      prisma.integration.findFirst.mockResolvedValue(null);

      const result = await service.listIrrigationRecommendations('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.length).toBe(1);
    });
  });
});
