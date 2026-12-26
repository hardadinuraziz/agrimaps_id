import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WeatherIntelligenceService } from './weather-intelligence.service.js';

describe('WeatherIntelligenceService', () => {
  let service: WeatherIntelligenceService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      integration: { findFirst: vi.fn(), update: vi.fn() },
      field: { findUnique: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new WeatherIntelligenceService(prisma, access as never);
  });

  describe('getWeatherIntelligence', () => {
    it('returns weather intelligence from connected integration', async () => {
      prisma.integration.findFirst.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        type: 'WEATHER',
        provider: 'OpenWeatherMap',
        status: 'CONNECTED',
        lastSyncedAt: new Date('2024-01-15'),
        config: {},
        credentials: {},
      });

      const result = await service.getWeatherIntelligence('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.provider).toBe('OpenWeatherMap');
      expect(result.dataSource).toContain('OpenWeatherMap');
      expect(result.explanation).toContain('OpenWeatherMap');
      expect(result.limitations.length).toBeGreaterThan(0);
    });

    it('throws NotFoundException when no weather integration exists', async () => {
      prisma.integration.findFirst.mockResolvedValue(null);

      await expect(
        service.getWeatherIntelligence('org_1', 'user_1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns weather intelligence even when integration is disconnected', async () => {
      prisma.integration.findFirst.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        type: 'WEATHER',
        provider: 'OpenWeatherMap',
        status: 'DISCONNECTED',
        lastSyncedAt: null,
        config: {},
        credentials: {},
      });

      const result = await service.getWeatherIntelligence('org_1', 'user_1');

      expect(result.provider).toBe('OpenWeatherMap');
      expect(result.status).toBeUndefined();
    });
  });

  describe('getWeatherForField', () => {
    it('returns weather intelligence for a field via organization', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        farm: { organizationId: 'org_1' },
      });
      prisma.integration.findFirst.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        type: 'WEATHER',
        provider: 'WeatherAPI',
        status: 'CONNECTED',
        lastSyncedAt: new Date('2024-01-15'),
        config: {},
        credentials: {},
      });

      const result = await service.getWeatherForField('field_1', 'user_1');

      expect(result.provider).toBe('WeatherAPI');
      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    });
  });

  describe('syncWeatherData', () => {
    it('updates lastSyncedAt and returns sync result', async () => {
      prisma.integration.findFirst.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        type: 'WEATHER',
        provider: 'OpenWeatherMap',
        status: 'CONNECTED',
      });
      prisma.integration.update.mockResolvedValue({});

      const result = await service.syncWeatherData('org_1', 'user_1');

      expect(result.synced).toBe(true);
      expect(prisma.integration.update).toHaveBeenCalledWith({
        where: { id: 'int_1' },
        data: { lastSyncedAt: expect.any(Date) },
      });
    });

    it('throws NotFoundException when no weather integration exists', async () => {
      prisma.integration.findFirst.mockResolvedValue(null);

      await expect(
        service.syncWeatherData('org_1', 'user_1'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
