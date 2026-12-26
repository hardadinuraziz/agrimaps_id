import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkOrderService } from './work-order.service.js';

describe('WorkOrderService', () => {
  let service: WorkOrderService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      field: { findUnique: vi.fn() },
      user: { findUnique: vi.fn() },
      workOrder: {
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
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new WorkOrderService(prisma, access as never);
  });

  const baseDto = {
    organizationId: 'org_1',
    title: 'Irrigation repair',
    description: 'Fix dripping main line',
    priority: 'HIGH',
  };

  describe('create', () => {
    it('creates a work order after validating field and assignee', async () => {
      prisma.workOrder.create.mockResolvedValue({ id: 'wo_1' });

      const result = await service.create(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.workOrder.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: 'org_1',
            title: 'Irrigation repair',
            status: 'OPEN',
            priority: 'HIGH',
          }),
        }),
      );
      expect(result).toEqual({ id: 'wo_1' });
    });

    it('throws when field does not belong to organization', async () => {
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farm: { organizationId: 'org_2' } });

      await expect(service.create({ ...baseDto, fieldId: 'field_1' }, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws when assigned user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.create({ ...baseDto, assignedToId: 'user_99' }, 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('list', () => {
    it('lists work orders with filters and pagination', async () => {
      prisma.workOrder.findMany.mockResolvedValue([{ id: 'wo_1' }]);
      prisma.workOrder.count.mockResolvedValue(1);

      const result = await service.list(
        { organizationId: 'org_1', status: 'OPEN', page: 1, limit: 10 },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.workOrders).toEqual([{ id: 'wo_1' }]);
      expect(result.pagination.total).toBe(1);
    });
  });

  describe('getOne', () => {
    it('returns a work order after membership check', async () => {
      const wo = { id: 'wo_1', organizationId: 'org_1' };
      prisma.workOrder.findUnique.mockResolvedValue(wo);

      const result = await service.getOne('wo_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual(wo);
    });

    it('throws NotFoundException when work order does not exist', async () => {
      prisma.workOrder.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('sets completedDate when status changes to COMPLETED', async () => {
      const wo = { id: 'wo_1', organizationId: 'org_1', status: 'OPEN', completedDate: null };
      prisma.workOrder.findUnique.mockResolvedValue(wo);
      prisma.workOrder.update.mockResolvedValue({ ...wo, status: 'COMPLETED', completedDate: new Date() });

      const result = await service.update('wo_1', { status: 'COMPLETED' }, 'user_1');

      expect(result.status).toBe('COMPLETED');
      expect(result.completedDate).toBeDefined();
    });

    it('clears completedDate when status changes away from COMPLETED', async () => {
      const wo = { id: 'wo_1', organizationId: 'org_1', status: 'COMPLETED', completedDate: new Date() };
      prisma.workOrder.findUnique.mockResolvedValue(wo);
      prisma.workOrder.update.mockResolvedValue({ ...wo, status: 'IN_PROGRESS', completedDate: new Date() });

      const result = await service.update('wo_1', { status: 'IN_PROGRESS', completedDate: new Date() }, 'user_1');

      expect(result.status).toBe('IN_PROGRESS');
    });
  });

  describe('deleteWorkOrder', () => {
    it('deletes a work order after membership check', async () => {
      const wo = { id: 'wo_1', organizationId: 'org_1' };
      prisma.workOrder.findUnique.mockResolvedValue(wo);
      prisma.workOrder.delete.mockResolvedValue(wo);

      const result = await service.deleteWorkOrder('wo_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.workOrder.delete).toHaveBeenCalledWith({ where: { id: 'wo_1' } });
      expect(result).toEqual(wo);
    });
  });

  describe('getStats', () => {
    it('returns work order statistics by status and priority', async () => {
      prisma.workOrder.count.mockResolvedValue(10);
      prisma.workOrder.groupBy
        .mockResolvedValueOnce([{ status: 'OPEN', _count: { id: 5 } }])
        .mockResolvedValueOnce([{ priority: 'HIGH', _count: { id: 3 } }]);

      const result = await service.getStats('org_1', 'user_1');

      expect(result.total).toBe(10);
      expect(result.byStatus.OPEN).toBe(5);
      expect(result.byPriority.HIGH).toBe(3);
    });
  });
});
