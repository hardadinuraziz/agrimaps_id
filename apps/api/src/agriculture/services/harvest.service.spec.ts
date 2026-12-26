import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HarvestService } from './harvest.service.js';

describe('HarvestService', () => {
  let service: HarvestService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      farm: { findUnique: vi.fn() },
      field: { findUnique: vi.fn() },
      cropCycle: { findUnique: vi.fn() },
      traceabilityBatch: { findUnique: vi.fn() },
      user: { findUnique: vi.fn() },
      harvest: {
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
    service = new HarvestService(prisma, access as never);
  });

  const baseDto = {
    organizationId: 'org_1',
    farmId: 'farm_1',
    fieldId: 'field_1',
    cropCycleId: 'cycle_1',
    harvestDate: '2024-06-15',
    harvestQuantity: 1000,
    unit: 'kg',
    qualityGrade: 'GRADE_A',
    responsibleUserId: 'user_1',
  };

  describe('create', () => {
    it('creates a harvest after validating farm, field, cycle, and membership', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farmId: 'farm_1' });
      prisma.cropCycle.findUnique.mockResolvedValue({ id: 'cycle_1', fieldId: 'field_1' });
      prisma.traceabilityBatch.findUnique.mockResolvedValue(null);
      prisma.user.findUnique.mockResolvedValue({ id: 'user_1' });
      prisma.harvest.create.mockResolvedValue({ id: 'harvest_1' });

      const result = await service.create(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.harvest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: 'org_1',
            farmId: 'farm_1',
            fieldId: 'field_1',
            cropCycleId: 'cycle_1',
            qualityGrade: 'GRADE_A',
            acceptedQuantity: 1000,
          }),
        }),
      );
      expect(result).toEqual({ id: 'harvest_1' });
    });

    it('throws when crop cycle does not belong to field', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farmId: 'farm_1' });
      prisma.cropCycle.findUnique.mockResolvedValue({ id: 'cycle_1', fieldId: 'other_field' });

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws when batch code already exists', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farmId: 'farm_1' });
      prisma.cropCycle.findUnique.mockResolvedValue({ id: 'cycle_1', fieldId: 'field_1' });
      prisma.traceabilityBatch.findUnique.mockResolvedValue({ id: 'batch_1' });

      await expect(service.create({ ...baseDto, batchCode: 'BATCH-001' }, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('list', () => {
    it('lists harvests with filters and pagination', async () => {
      prisma.harvest.findMany.mockResolvedValue([{ id: 'harvest_1' }]);
      prisma.harvest.count.mockResolvedValue(1);

      const result = await service.list(
        { organizationId: 'org_1', qualityGrade: 'GRADE_A', page: 1, limit: 10 },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.harvest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: 'org_1', qualityGrade: 'GRADE_A' },
          skip: 0,
          take: 10,
        }),
      );
      expect(result).toHaveProperty('harvests');
      expect(result).toHaveProperty('pagination');
    });
  });

  describe('getOne', () => {
    it('returns a harvest after membership check', async () => {
      const harvest = { id: 'harvest_1', organizationId: 'org_1' };
      prisma.harvest.findUnique.mockResolvedValue(harvest);

      const result = await service.getOne('harvest_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual(harvest);
    });

    it('throws NotFoundException when harvest does not exist', async () => {
      prisma.harvest.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteHarvest', () => {
    it('deletes a harvest after membership check', async () => {
      const harvest = { id: 'harvest_1', organizationId: 'org_1' };
      prisma.harvest.findUnique.mockResolvedValue(harvest);
      prisma.harvest.delete.mockResolvedValue(harvest);

      const result = await service.deleteHarvest('harvest_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.harvest.delete).toHaveBeenCalledWith({ where: { id: 'harvest_1' } });
      expect(result).toEqual(harvest);
    });
  });
});
