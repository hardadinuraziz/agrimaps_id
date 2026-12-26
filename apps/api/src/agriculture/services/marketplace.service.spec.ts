import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MarketplaceService } from './marketplace.service.js';

describe('MarketplaceService', () => {
  let service: MarketplaceService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      marketplaceListing: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        groupBy: vi.fn(),
      },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi
        .fn()
        .mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new MarketplaceService(prisma, access as never);
  });

  const baseDto = {
    organizationId: 'org_1',
    sellerId: 'user_1',
    title: 'Organic Rice Seed',
    category: 'SEED',
    price: 50000,
  };

  describe('create', () => {
    it('creates a listing after verifying membership', async () => {
      prisma.marketplaceListing.create.mockResolvedValue({ id: 'list_1' });

      const result = await service.create(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.marketplaceListing.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: 'org_1',
            title: 'Organic Rice Seed',
            status: 'DRAFT',
            currency: 'IDR',
          }),
        }),
      );
      expect(result).toEqual({ id: 'list_1' });
    });

    it('rejects an invalid category', async () => {
      await expect(
        service.create({ ...baseDto, category: 'INVALID' }, 'user_1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an invalid status', async () => {
      await expect(
        service.create({ ...baseDto, status: 'INVALID' }, 'user_1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('list', () => {
    it('paginates and returns listings with pagination metadata', async () => {
      prisma.marketplaceListing.findMany.mockResolvedValue([{ id: 'list_1' }]);
      prisma.marketplaceListing.count.mockResolvedValue(25);

      const result = await service.list({ page: 2, limit: 10 });

      expect(prisma.marketplaceListing.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 }),
      );
      expect(result.pagination).toEqual({
        page: 2,
        limit: 10,
        total: 25,
        totalPages: 3,
      });
    });

    it('applies search and price filters', async () => {
      prisma.marketplaceListing.findMany.mockResolvedValue([]);
      prisma.marketplaceListing.count.mockResolvedValue(0);

      await service.list({
        search: 'rice',
        category: 'SEED',
        status: 'ACTIVE',
        minPrice: 1000,
        maxPrice: 90000,
      });

      const arg = prisma.marketplaceListing.findMany.mock.calls[0][0];
      expect(arg.where.category).toBe('SEED');
      expect(arg.where.status).toBe('ACTIVE');
      expect(arg.where.price.gte).toBe(1000);
      expect(arg.where.price.lte).toBe(90000);
      expect(arg.where.OR).toBeDefined();
    });

    it('caps the limit at 100', async () => {
      prisma.marketplaceListing.findMany.mockResolvedValue([]);
      prisma.marketplaceListing.count.mockResolvedValue(0);

      await service.list({ limit: 1000 });

      const arg = prisma.marketplaceListing.findMany.mock.calls[0][0];
      expect(arg.take).toBe(100);
    });
  });

  describe('getOne', () => {
    it('throws NotFoundException when the listing does not exist', async () => {
      prisma.marketplaceListing.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('returns the listing when it exists', async () => {
      prisma.marketplaceListing.findUnique.mockResolvedValue({ id: 'list_1' });

      await expect(service.getOne('list_1')).resolves.toEqual({ id: 'list_1' });
    });
  });

  describe('update', () => {
    it('verifies membership and updates the listing', async () => {
      prisma.marketplaceListing.findUnique.mockResolvedValue({
        id: 'list_1',
        organizationId: 'org_1',
      });
      prisma.marketplaceListing.update.mockResolvedValue({ id: 'list_1' });

      await service.update('list_1', { title: 'New Title' }, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.marketplaceListing.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'list_1' },
        }),
      );
    });

    it('rejects an invalid category on update', async () => {
      prisma.marketplaceListing.findUnique.mockResolvedValue({
        id: 'list_1',
        organizationId: 'org_1',
      });

      await expect(
        service.update('list_1', { category: 'INVALID' }, 'user_1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('getStats', () => {
    it('aggregates totals by status and category', async () => {
      prisma.marketplaceListing.count.mockResolvedValue(3);
      prisma.marketplaceListing.groupBy
        .mockResolvedValueOnce([{ status: 'ACTIVE', _count: { id: 2 } }])
        .mockResolvedValueOnce([{ category: 'SEED', _count: { id: 1 } }]);

      const result = await service.getStats('org_1', 'user_1');

      expect(result.total).toBe(3);
      expect(result.byStatus).toEqual({ ACTIVE: 2 });
      expect(result.byCategory).toEqual({ SEED: 1 });
    });
  });
});