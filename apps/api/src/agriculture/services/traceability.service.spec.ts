import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TraceabilityService } from './traceability.service.js';

describe('TraceabilityService', () => {
  let service: TraceabilityService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      cropCycle: { findUnique: vi.fn() },
      traceabilityBatch: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      traceabilityEvent: { create: vi.fn(), findMany: vi.fn(), count: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new TraceabilityService(prisma, access as never);
  });

  const baseDto = {
    batchCode: 'BATCH-2024-001',
    productName: 'Organic Rice',
    quantity: 500,
    unit: 'kg',
  };

  describe('createBatch', () => {
    it('creates a traceability batch after validating crop cycle and membership', async () => {
      prisma.traceabilityBatch.create.mockResolvedValue({ id: 'batch_1' });

      const result = await service.createBatch(baseDto, 'user_1');

      expect(prisma.traceabilityBatch.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            batchCode: 'BATCH-2024-001',
            productName: 'Organic Rice',
            status: 'PLANTED',
          }),
        }),
      );
      expect(result).toEqual({ id: 'batch_1' });
    });

    it('validates crop cycle membership when cropCycleId is provided', async () => {
      prisma.cropCycle.findUnique.mockResolvedValue({ id: 'cycle_1', organizationId: 'org_1' });
      prisma.traceabilityBatch.create.mockResolvedValue({ id: 'batch_1' });

      await service.createBatch({ ...baseDto, cropCycleId: 'cycle_1' }, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    });

    it('throws when crop cycle does not exist', async () => {
      prisma.cropCycle.findUnique.mockResolvedValue(null);

      await expect(
        service.createBatch({ ...baseDto, cropCycleId: 'missing' }, 'user_1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when status is invalid', async () => {
      await expect(
        service.createBatch({ ...baseDto, status: 'INVALID_STATUS' }, 'user_1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('listBatches', () => {
    it('lists traceability batches with pagination', async () => {
      prisma.traceabilityBatch.findMany.mockResolvedValue([{ id: 'batch_1' }]);
      prisma.traceabilityBatch.count.mockResolvedValue(1);

      const result = await service.listBatches(
        { organizationId: 'org_1', page: 1, limit: 10 },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.batches).toEqual([{ id: 'batch_1' }]);
      expect(result.pagination.total).toBe(1);
    });
  });

  describe('getBatch', () => {
    it('returns a batch after membership check', async () => {
      const batch = { id: 'batch_1', cropCycleId: null };
      prisma.traceabilityBatch.findUnique.mockResolvedValue(batch);

      const result = await service.getBatch('batch_1', 'user_1');

      expect(result).toEqual(batch);
    });

    it('throws NotFoundException when batch does not exist', async () => {
      prisma.traceabilityBatch.findUnique.mockResolvedValue(null);

      await expect(service.getBatch('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('validates membership when batch has a crop cycle', async () => {
      const batch = {
        id: 'batch_1',
        cropCycleId: 'cycle_1',
        cropCycle: { organizationId: 'org_1' },
      };
      prisma.traceabilityBatch.findUnique.mockResolvedValue(batch);
      prisma.cropCycle.findUnique.mockResolvedValue({ organizationId: 'org_1' });

      await service.getBatch('batch_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    });
  });

  describe('updateBatch', () => {
    it('throws when status is invalid', async () => {
      const batch = { id: 'batch_1', cropCycleId: null };
      prisma.traceabilityBatch.findUnique.mockResolvedValue(batch);

      await expect(
        service.updateBatch('batch_1', { status: 'INVALID' }, 'user_1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('updates a batch', async () => {
      const batch = { id: 'batch_1', cropCycleId: null };
      prisma.traceabilityBatch.findUnique.mockResolvedValue(batch);
      prisma.traceabilityBatch.update.mockResolvedValue({ ...batch, productName: 'Updated Rice' });

      const result = await service.updateBatch('batch_1', { productName: 'Updated Rice' }, 'user_1');

      expect(result.productName).toBe('Updated Rice');
    });
  });

  describe('deleteBatch', () => {
    it('deletes a batch after authorization', async () => {
      const batch = { id: 'batch_1', cropCycleId: null };
      prisma.traceabilityBatch.findUnique.mockResolvedValue(batch);
      prisma.traceabilityBatch.delete.mockResolvedValue(batch);

      const result = await service.deleteBatch('batch_1', 'user_1');

      expect(prisma.traceabilityBatch.delete).toHaveBeenCalledWith({ where: { id: 'batch_1' } });
      expect(result).toEqual(batch);
    });
  });

  describe('addEvent', () => {
    it('adds a traceability event to a batch', async () => {
      const batch = { id: 'batch_1', cropCycleId: null };
      prisma.traceabilityBatch.findUnique.mockResolvedValue(batch);
      prisma.traceabilityEvent.create.mockResolvedValue({ id: 'event_1' });

      const result = await service.addEvent(
        'batch_1',
        { eventType: 'HARVESTED', notes: 'First harvest' },
        'user_1',
      );

      expect(prisma.traceabilityEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            traceabilityBatchId: 'batch_1',
            eventType: 'HARVESTED',
            notes: 'First harvest',
          }),
        }),
      );
      expect(result).toEqual({ id: 'event_1' });
    });
  });

  describe('listEvents', () => {
    it('lists events for a batch', async () => {
      const batch = { id: 'batch_1', cropCycleId: null };
      prisma.traceabilityBatch.findUnique.mockResolvedValue(batch);
      prisma.traceabilityEvent.findMany.mockResolvedValue([{ id: 'event_1' }]);

      const result = await service.listEvents('batch_1', 'user_1');

      expect(result).toEqual([{ id: 'event_1' }]);
    });
  });

  describe('getStats', () => {
    it('returns traceability statistics', async () => {
      prisma.traceabilityBatch.findMany.mockResolvedValue([
        { id: 'batch_1', status: 'HARVESTED', cropCycle: { name: 'Rice 2024' } },
        { id: 'batch_2', status: 'GROWING', cropCycle: { name: 'Corn 2024' } },
      ]);
      prisma.traceabilityEvent.count.mockResolvedValue(5);

      const result = await service.getStats('org_1', 'user_1');

      expect(result.totalBatches).toBe(2);
      expect(result.byStatus.HARVESTED).toBe(1);
      expect(result.byStatus.GROWING).toBe(1);
      expect(result.totalEvents).toBe(5);
    });
  });
});
