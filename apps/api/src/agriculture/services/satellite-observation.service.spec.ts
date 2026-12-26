import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SatelliteObservationService } from './satellite-observation.service.js';

describe('SatelliteObservationService', () => {
  let service: SatelliteObservationService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      farm: { findUnique: vi.fn() },
      field: { findUnique: vi.fn() },
      satelliteImagery: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new SatelliteObservationService(prisma, access as never);
  });

  const baseDto = {
    fieldId: 'field_1',
    source: 'SENTINEL_2',
    observationType: 'SATELLITE',
    captureDate: '2024-01-15',
    ndvi: 0.75,
    evi: 0.60,
    cloudCover: 10,
    imageUrl: 'https://example.com/image.tif',
  };

  describe('create', () => {
    it('creates a satellite observation after validating field and membership', async () => {
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farm: { organizationId: 'org_1' } });
      prisma.satelliteImagery.create.mockResolvedValue({ id: 'obs_1' });

      const result = await service.create(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.satelliteImagery.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            fieldId: 'field_1',
            source: 'SENTINEL_2',
            ndvi: 0.75,
            status: 'PENDING',
          }),
        }),
      );
      expect(result).toEqual({ id: 'obs_1' });
    });

    it('throws when field does not belong to organization', async () => {
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farm: { organizationId: 'org_2' } });
      access.requireMembership.mockRejectedValueOnce(new BadRequestException('Not authorized'));

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('list', () => {
    it('lists satellite observations with filters and pagination', async () => {
      prisma.satelliteImagery.findMany.mockResolvedValue([{ id: 'obs_1' }]);
      prisma.satelliteImagery.count.mockResolvedValue(1);

      const result = await service.list(
        {
          organizationId: 'org_1',
          fieldId: 'field_1',
          source: 'SENTINEL_2',
          page: 1,
          limit: 10,
        },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.satelliteImagery.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            field: { farm: { organizationId: 'org_1' } },
            fieldId: 'field_1',
            source: 'SENTINEL_2',
          },
          skip: 0,
          take: 10,
        }),
      );
      expect(result).toHaveProperty('observations');
      expect(result).toHaveProperty('pagination');
    });
  });

  describe('getOne', () => {
    it('returns an observation after membership check', async () => {
      const obs = { id: 'obs_1', field: { farm: { organizationId: 'org_1' } } };
      prisma.satelliteImagery.findUnique.mockResolvedValue(obs);

      const result = await service.getOne('obs_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual(obs);
    });

    it('throws NotFoundException when observation does not exist', async () => {
      prisma.satelliteImagery.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('updates an observation after membership check', async () => {
      const obs = { id: 'obs_1', field: { farm: { organizationId: 'org_1' } } };
      prisma.satelliteImagery.findUnique.mockResolvedValue(obs);
      prisma.satelliteImagery.update.mockResolvedValue({ ...obs, ndvi: 0.80 });

      const result = await service.update('obs_1', { ndvi: 0.80 }, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.ndvi).toBe(0.80);
    });
  });

  describe('deleteObservation', () => {
    it('deletes an observation after membership check', async () => {
      const obs = { id: 'obs_1', field: { farm: { organizationId: 'org_1' } } };
      prisma.satelliteImagery.findUnique.mockResolvedValue(obs);
      prisma.satelliteImagery.delete.mockResolvedValue(obs);

      const result = await service.deleteObservation('obs_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.satelliteImagery.delete).toHaveBeenCalledWith({ where: { id: 'obs_1' } });
      expect(result).toEqual(obs);
    });
  });
});
