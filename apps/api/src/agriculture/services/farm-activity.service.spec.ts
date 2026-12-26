import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FarmActivityService } from './farm-activity.service.js';

describe('FarmActivityService', () => {
  let service: FarmActivityService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      farm: { findUnique: vi.fn() },
      field: { findUnique: vi.fn() },
      cropCycle: { findUnique: vi.fn() },
      user: { findUnique: vi.fn() },
      farmActivity: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      inventoryItem: { findUnique: vi.fn(), update: vi.fn() },
      inventoryMovement: { create: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    const inventory = {
      createItem: vi.fn(),
      updateItem: vi.fn(),
      deleteItem: vi.fn(),
      listItems: vi.fn(),
      getItem: vi.fn(),
      createMovement: vi.fn(),
      listMovements: vi.fn(),
      getMovement: vi.fn(),
      updateMovement: vi.fn(),
      deleteMovement: vi.fn(),
    };
    service = new FarmActivityService(prisma, access as never, inventory as never);
  });

  const baseDto = {
    organizationId: 'org_1',
    farmId: 'farm_1',
    category: 'PLANTING',
    activityDate: '2024-01-15',
    responsibleUserId: 'user_1',
    description: 'Land preparation',
  };

  describe('create', () => {
    it('creates a farm activity after validating farm and membership', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
      prisma.user.findUnique.mockResolvedValue({ id: 'user_1' });
      prisma.farmActivity.create.mockResolvedValue({ id: 'activity_1' });

      const result = await service.create(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.farmActivity.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: 'org_1',
            farmId: 'farm_1',
            category: 'PLANTING',
            responsibleUserId: 'user_1',
          }),
        }),
      );
      expect(result).toEqual({ id: 'activity_1' });
    });

    it('throws when farm does not belong to organization', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_2' });

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws when responsible user not found', async () => {
      prisma.farm.findUnique.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('list', () => {
    it('lists farm activities with filters and pagination', async () => {
      prisma.farmActivity.findMany.mockResolvedValue([{ id: 'activity_1' }]);
      prisma.farmActivity.count.mockResolvedValue(1);

      const result = await service.list(
        { organizationId: 'org_1', category: 'PLANTING', page: 1, limit: 10 },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.farmActivity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: 'org_1', category: 'PLANTING' },
          skip: 0,
          take: 10,
        }),
      );
      expect(result).toHaveProperty('activities');
      expect(result).toHaveProperty('pagination');
    });
  });

  describe('getOne', () => {
    it('returns a farm activity after membership check', async () => {
      const activity = { id: 'activity_1', organizationId: 'org_1' };
      prisma.farmActivity.findUnique.mockResolvedValue(activity);

      const result = await service.getOne('activity_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual(activity);
    });

    it('throws NotFoundException when activity does not exist', async () => {
      prisma.farmActivity.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteActivity', () => {
    it('deletes a farm activity after membership check', async () => {
      const activity = { id: 'activity_1', organizationId: 'org_1' };
      prisma.farmActivity.findUnique.mockResolvedValue(activity);
      prisma.farmActivity.delete.mockResolvedValue(activity);

      const result = await service.deleteActivity('activity_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.farmActivity.delete).toHaveBeenCalledWith({ where: { id: 'activity_1' } });
      expect(result).toEqual(activity);
    });
  });
});
