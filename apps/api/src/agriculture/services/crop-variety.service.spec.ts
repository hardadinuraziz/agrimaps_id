import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CropVarietyService } from './crop-variety.service.js';

describe('CropVarietyService', () => {
  let service: CropVarietyService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      cropCategory: {
        create: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      cropVariety: {
        create: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      cropCycle: { count: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new CropVarietyService(prisma, access as never);
  });

  describe('createCropCategory', () => {
    it('creates a crop category after membership check', async () => {
      prisma.cropCategory.create.mockResolvedValue({ id: 'cat_1' });

      const result = await service.createCropCategory(
        { name: 'Grains', description: 'Cereal grains', organizationId: 'org_1' },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.cropCategory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Grains',
            description: 'Cereal grains',
            organizationId: 'org_1',
          }),
        }),
      );
      expect(result).toEqual({ id: 'cat_1' });
    });
  });

  describe('listCropCategories', () => {
    it('lists crop categories for an organization', async () => {
      prisma.cropCategory.findMany.mockResolvedValue([{ id: 'cat_1', name: 'Grains' }]);

      const result = await service.listCropCategories('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual([{ id: 'cat_1', name: 'Grains' }]);
    });
  });

  describe('updateCropCategory', () => {
    it('throws when category does not exist', async () => {
      prisma.cropCategory.findUnique.mockResolvedValue(null);

      await expect(
        service.updateCropCategory('missing', { name: 'New Name' }, 'user_1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('updates a category after membership check', async () => {
      const cat = { id: 'cat_1', organizationId: 'org_1' };
      prisma.cropCategory.findUnique.mockResolvedValue(cat);
      prisma.cropCategory.update.mockResolvedValue({ ...cat, name: 'Updated Grains' });

      const result = await service.updateCropCategory(
        'cat_1',
        { name: 'Updated Grains' },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.name).toBe('Updated Grains');
    });
  });

  describe('deleteCropCategory', () => {
    it('deletes a category after membership check', async () => {
      const cat = { id: 'cat_1', organizationId: 'org_1', cropVarieties: [] };
      prisma.cropCategory.findUnique.mockResolvedValue(cat);
      prisma.cropCategory.delete.mockResolvedValue(cat);

      const result = await service.deleteCropCategory('cat_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.cropCategory.delete).toHaveBeenCalledWith({ where: { id: 'cat_1' } });
      expect(result).toEqual(cat);
    });
  });

  describe('createCropVariety', () => {
    it('creates a crop variety after validating category', async () => {
      prisma.cropCategory.findUnique.mockResolvedValue({ id: 'cat_1', organizationId: 'org_1' });
      prisma.cropVariety.findFirst.mockResolvedValue(null);
      prisma.cropVariety.create.mockResolvedValue({ id: 'var_1' });

      const result = await service.createCropVariety(
        {
          name: 'IR64 Rice',
          categoryId: 'cat_1',
          scientificName: 'Oryza sativa',
          maturityDays: 120,
          organizationId: 'org_1',
        },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      const createCall = prisma.cropVariety.create.mock.calls[0][0];
      expect(createCall.data.name).toBe('IR64 Rice');
      expect(createCall.data.categoryId).toBe('cat_1');
      expect(createCall.data.status).toBe('ACTIVE');
      expect(result).toEqual({ id: 'var_1' });
    });

    it('throws when category does not belong to organization', async () => {
      prisma.cropCategory.findUnique.mockResolvedValue({ id: 'cat_1', organizationId: 'org_2' });
      access.requireMembership.mockRejectedValueOnce(new BadRequestException('Not authorized'));

      await expect(
        service.createCropVariety(
          { name: 'IR64 Rice', categoryId: 'cat_1', organizationId: 'org_1' },
          'user_1',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('listCropVarieties', () => {
    it('lists crop varieties with optional category filter', async () => {
      prisma.cropVariety.findMany.mockResolvedValue([{ id: 'var_1', name: 'IR64 Rice' }]);

      const result = await service.listCropVarieties('org_1', 'user_1', 'cat_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual([{ id: 'var_1', name: 'IR64 Rice' }]);
    });
  });

  describe('updateCropVariety', () => {
    it('throws when variety does not exist', async () => {
      prisma.cropVariety.findUnique.mockResolvedValue(null);

      await expect(
        service.updateCropVariety('missing', { name: 'New' }, 'user_1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('updates a variety after membership check', async () => {
      const variety = { id: 'var_1', category: { organizationId: 'org_1' } };
      prisma.cropVariety.findUnique.mockResolvedValue(variety);
      prisma.cropVariety.update.mockResolvedValue({ ...variety, name: 'Updated' });

      const result = await service.updateCropVariety(
        'var_1',
        { name: 'Updated' },
        'user_1',
      );

      expect(result.name).toBe('Updated');
    });
  });

  describe('deleteCropVariety', () => {
    it('deletes a variety', async () => {
      const variety = { id: 'var_1', category: { organizationId: 'org_1' } };
      prisma.cropVariety.findUnique.mockResolvedValue(variety);
      prisma.cropCycle.count.mockResolvedValue(0);
      prisma.cropVariety.delete.mockResolvedValue(variety);

      const result = await service.deleteCropVariety('var_1', 'user_1');

      expect(prisma.cropVariety.delete).toHaveBeenCalledWith({ where: { id: 'var_1' } });
      expect(result).toEqual(variety);
    });
  });
});
