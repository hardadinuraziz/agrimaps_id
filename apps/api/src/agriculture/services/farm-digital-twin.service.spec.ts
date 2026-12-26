import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FarmDigitalTwinService } from './farm-digital-twin.service.js';

describe('FarmDigitalTwinService', () => {
  let service: FarmDigitalTwinService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      farm: { findUnique: vi.fn() },
      field: { findUnique: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new FarmDigitalTwinService(prisma, access as never);
  });

  describe('getFarmOverview', () => {
    it('returns farm overview after membership check', async () => {
      const farm = {
        id: 'farm_1',
        name: 'Green Farm',
        organizationId: 'org_1',
        organization: { name: 'Agri Org' },
        fields: [],
        farmActivities: [],
        harvests: [],
      };
      prisma.farm.findUnique.mockResolvedValue(farm);

      const result = await service.getFarmOverview('farm_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.name).toBe('Green Farm');
      expect(result.totalFields).toBe(0);
    });

    it('throws NotFoundException when farm does not exist', async () => {
      prisma.farm.findUnique.mockResolvedValue(null);

      await expect(service.getFarmOverview('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getFieldOverview', () => {
    it('returns field overview after membership check', async () => {
      const field = {
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1', name: 'Green Farm', organization: { name: 'Agri Org' } },
        cropCycles: [],
        satelliteImagery: [],
        aiPredictions: [],
        farmActivities: [],
        harvests: [],
        soilAnalyses: [],
      };
      prisma.field.findUnique.mockResolvedValue(field);

      const result = await service.getFieldOverview('field_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.name).toBe('North Field');
      expect(result.farmName).toBe('Green Farm');
    });

    it('throws NotFoundException when field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(service.getFieldOverview('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
