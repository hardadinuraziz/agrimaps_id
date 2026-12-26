import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CropCycleService } from './crop-cycle.service.js';

describe('CropCycleService', () => {
  let service: CropCycleService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      farm: { findUnique: vi.fn() },
      field: { findUnique: vi.fn() },
      cropVariety: { findUnique: vi.fn() },
      cropCycle: {
        create: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
      },
      farmActivity: { count: vi.fn() },
      harvest: { count: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new CropCycleService(prisma, access as never);
  });

  const baseDto = {
    organizationId: 'org_1',
    farmId: 'farm_1',
    fieldId: 'field_1',
    name: 'Rice Cycle 2024',
    plantingDate: '2024-01-01',
    expectedHarvest: '2024-06-01',
  };

  describe('create', () => {
    it('creates a crop cycle after validating farm, field, and membership', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farmId: 'farm_1' });
      prisma.cropCycle.findFirst.mockResolvedValue(null);
      prisma.cropCycle.create.mockResolvedValue({ id: 'cycle_1' });

      const result = await service.create(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.cropCycle.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: 'org_1',
            farmId: 'farm_1',
            fieldId: 'field_1',
            name: 'Rice Cycle 2024',
            status: 'PLANNED',
          }),
        }),
      );
      expect(result).toEqual({ id: 'cycle_1' });
    });

    it('throws when farm does not belong to organization', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_2' });

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws when field already has an active crop cycle', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farmId: 'farm_1' });
      prisma.cropCycle.findFirst.mockResolvedValue({ id: 'cycle_active' });

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('list', () => {
    it('lists crop cycles with filters', async () => {
      prisma.cropCycle.findMany.mockResolvedValue([{ id: 'cycle_1' }]);

      const result = await service.list('org_1', 'user_1', 'field_1', 'PLANNED');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.cropCycle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: 'org_1', fieldId: 'field_1', status: 'PLANNED' },
          include: expect.any(Object),
          orderBy: { updatedAt: 'desc' },
        }),
      );
      expect(result).toEqual([{ id: 'cycle_1' }]);
    });
  });

  describe('getOne', () => {
    it('returns a crop cycle with relations after membership check', async () => {
      const cycle = {
        id: 'cycle_1',
        organizationId: 'org_1',
        field: { farm: {} },
      };
      prisma.cropCycle.findUnique.mockResolvedValue(cycle);

      const result = await service.getOne('cycle_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual(cycle);
    });

    it('throws NotFoundException when cycle does not exist', async () => {
      prisma.cropCycle.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteCycle', () => {
    it('deletes a crop cycle with no associated activities or harvests', async () => {
      const cycle = { id: 'cycle_1', organizationId: 'org_1' };
      prisma.cropCycle.findUnique.mockResolvedValue(cycle);
      prisma.farmActivity.count.mockResolvedValue(0);
      prisma.harvest.count.mockResolvedValue(0);
      prisma.cropCycle.delete.mockResolvedValue(cycle);

      const result = await service.deleteCycle('cycle_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.cropCycle.delete).toHaveBeenCalledWith({ where: { id: 'cycle_1' } });
      expect(result).toEqual(cycle);
    });

    it('throws when crop cycle has associated activities', async () => {
      const cycle = { id: 'cycle_1', organizationId: 'org_1' };
      prisma.cropCycle.findUnique.mockResolvedValue(cycle);
      prisma.farmActivity.count.mockResolvedValue(3);

      await expect(service.deleteCycle('cycle_1', 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('transitionLifecycleStage', () => {
    it('transitions lifecycle stage when transition is valid', async () => {
      const cycle = {
        id: 'cycle_1',
        organizationId: 'org_1',
        lifecycleStage: 'LAND_PREPARATION',
      };
      prisma.cropCycle.findUnique.mockResolvedValue(cycle);
      prisma.cropCycle.update.mockResolvedValue({ ...cycle, lifecycleStage: 'PLANTING' });

      const result = await service.transitionLifecycleStage(
        'cycle_1',
        { lifecycleStage: 'PLANTING' },
        'user_1',
      );

      expect(result.lifecycleStage).toBe('PLANTING');
    });

    it('throws when transition is invalid', async () => {
      const cycle = {
        id: 'cycle_1',
        organizationId: 'org_1',
        lifecycleStage: 'HARVEST',
      };
      prisma.cropCycle.findUnique.mockResolvedValue(cycle);

      await expect(
        service.transitionLifecycleStage('cycle_1', { lifecycleStage: 'GERMINATION' }, 'user_1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('validateLifecycleTransition', () => {
    it('returns true for valid transition', async () => {
      const result = await service.validateLifecycleTransition('LAND_PREPARATION', 'PLANTING');
      expect(result).toBe(true);
    });

    it('returns false for invalid transition', async () => {
      const result = await service.validateLifecycleTransition('HARVEST', 'GERMINATION');
      expect(result).toBe(false);
    });
  });
});
