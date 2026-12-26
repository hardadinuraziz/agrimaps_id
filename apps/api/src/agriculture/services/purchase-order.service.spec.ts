import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PurchaseOrderService } from './purchase-order.service.js';

describe('PurchaseOrderService', () => {
  let service: PurchaseOrderService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      supplier: { findUnique: vi.fn() },
      purchaseOrder: {
        create: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        groupBy: vi.fn(),
        aggregate: vi.fn(),
      },
      purchaseOrderItem: { create: vi.fn(), findUnique: vi.fn(), update: vi.fn(), count: vi.fn() },
      inventoryItem: { findUnique: vi.fn(), update: vi.fn() },
      inventoryMovement: { create: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new PurchaseOrderService(prisma, access as never);
  });

  const baseDto = {
    organizationId: 'org_1',
    supplierId: 'supplier_1',
    poNumber: 'PO-2024-001',
  };

  describe('create', () => {
    it('creates a purchase order after validating supplier and unique PO number', async () => {
      prisma.supplier.findUnique.mockResolvedValue({ id: 'supplier_1', organizationId: 'org_1' });
      prisma.purchaseOrder.findUnique.mockResolvedValue(null);
      prisma.purchaseOrder.create.mockResolvedValue({ id: 'po_1' });

      const result = await service.create(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.purchaseOrder.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: 'org_1',
            supplierId: 'supplier_1',
            poNumber: 'PO-2024-001',
            status: 'DRAFT',
          }),
        }),
      );
      expect(result).toEqual({ id: 'po_1' });
    });

    it('throws when supplier does not belong to organization', async () => {
      prisma.supplier.findUnique.mockResolvedValue({ id: 'supplier_1', organizationId: 'org_2' });

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws when PO number already exists', async () => {
      prisma.supplier.findUnique.mockResolvedValue({ id: 'supplier_1', organizationId: 'org_1' });
      prisma.purchaseOrder.findUnique.mockResolvedValue({ id: 'po_existing' });

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('list', () => {
    it('lists purchase orders with pagination', async () => {
      prisma.purchaseOrder.findMany.mockResolvedValue([{ id: 'po_1' }]);
      prisma.purchaseOrder.count.mockResolvedValue(1);

      const result = await service.list(
        { organizationId: 'org_1', status: 'DRAFT', page: 1, limit: 10 },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.purchaseOrders).toEqual([{ id: 'po_1' }]);
      expect(result.pagination.total).toBe(1);
    });
  });

  describe('getOne', () => {
    it('returns a purchase order with relations after membership check', async () => {
      const po = { id: 'po_1', organizationId: 'org_1' };
      prisma.purchaseOrder.findUnique.mockResolvedValue(po);

      const result = await service.getOne('po_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual(po);
    });

    it('throws NotFoundException when PO does not exist', async () => {
      prisma.purchaseOrder.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deletePurchaseOrder', () => {
    it('throws when PO is not DRAFT or CANCELLED', async () => {
      const po = { id: 'po_1', organizationId: 'org_1', status: 'RECEIVED' };
      prisma.purchaseOrder.findUnique.mockResolvedValue(po);

      await expect(service.deletePurchaseOrder('po_1', 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('deletes a DRAFT purchase order', async () => {
      const po = { id: 'po_1', organizationId: 'org_1', status: 'DRAFT' };
      prisma.purchaseOrder.findUnique.mockResolvedValue(po);
      prisma.purchaseOrder.delete.mockResolvedValue(po);

      const result = await service.deletePurchaseOrder('po_1', 'user_1');

      expect(prisma.purchaseOrder.delete).toHaveBeenCalledWith({ where: { id: 'po_1' } });
      expect(result).toEqual(po);
    });
  });

  describe('receive', () => {
    it('receives a purchase order and updates inventory', async () => {
      const po = {
        id: 'po_1',
        organizationId: 'org_1',
        status: 'DRAFT',
        items: [{ id: 'item_1', purchaseOrderId: 'po_1', itemName: 'Fertilizer', quantityOrdered: 100, quantityReceived: 0, totalCost: 500, inventoryItemId: 'inv_1', unitCost: 5 }],
        poNumber: 'PO-2024-001',
      };
      prisma.purchaseOrder.findUnique.mockResolvedValue(po);
      prisma.purchaseOrderItem.findUnique.mockResolvedValue(po.items[0]);
      prisma.purchaseOrderItem.update.mockResolvedValue({ ...po.items[0], quantityReceived: 50 });
      prisma.purchaseOrder.update.mockResolvedValue({ ...po, status: 'PARTIALLY_RECEIVED' });
      prisma.inventoryItem.findUnique.mockResolvedValue({ id: 'inv_1' });
      prisma.inventoryItem.update.mockResolvedValue({});
      prisma.inventoryMovement.create.mockResolvedValue({});

      const result = await service.receive(
        'po_1',
        { receivedItems: [{ itemId: 'item_1', quantityReceived: 50 }] },
        'user_1',
      );

      expect(result.status).toBe('PARTIALLY_RECEIVED');
    });

    it('throws when PO is already received', async () => {
      const po = { id: 'po_1', organizationId: 'org_1', status: 'RECEIVED' };
      prisma.purchaseOrder.findUnique.mockResolvedValue(po);

      await expect(
        service.receive('po_1', { receivedItems: [] }, 'user_1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('submit', () => {
    it('throws when PO has no items', async () => {
      const po = { id: 'po_1', organizationId: 'org_1', status: 'DRAFT' };
      prisma.purchaseOrder.findUnique.mockResolvedValue(po);
      prisma.purchaseOrderItem.count.mockResolvedValue(0);

      await expect(service.submit('po_1', 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('submits a DRAFT PO with items', async () => {
      const po = { id: 'po_1', organizationId: 'org_1', status: 'DRAFT' };
      prisma.purchaseOrder.findUnique.mockResolvedValue(po);
      prisma.purchaseOrderItem.count.mockResolvedValue(2);
      prisma.purchaseOrder.update.mockResolvedValue({ ...po, status: 'SUBMITTED' });

      const result = await service.submit('po_1', 'user_1');

      expect(result.status).toBe('SUBMITTED');
    });
  });

  describe('getStats', () => {
    it('returns purchase order statistics', async () => {
      prisma.purchaseOrder.count.mockResolvedValue(5);
      prisma.purchaseOrder.groupBy.mockResolvedValue([
        { status: 'DRAFT', _count: { id: 2 } },
        { status: 'RECEIVED', _count: { id: 3 } },
      ]);
      prisma.purchaseOrder.aggregate.mockResolvedValue({ _sum: { totalAmount: 15000000 } });

      const result = await service.getStats('org_1', 'user_1');

      expect(result.total).toBe(5);
      expect(result.byStatus.DRAFT).toBe(2);
      expect(result.byStatus.RECEIVED).toBe(3);
      expect(result.totalReceivedValue).toBe(15000000);
    });
  });
});
