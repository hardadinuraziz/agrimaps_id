import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InventoryService } from './inventory.service.js';

describe('InventoryService', () => {
  let service: InventoryService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      field: { findUnique: vi.fn() },
      supplier: { findUnique: vi.fn() },
      inventoryItem: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      inventoryMovement: { create: vi.fn(), findMany: vi.fn(), count: vi.fn() },
      purchaseOrder: { findUnique: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new InventoryService(prisma, access as never);
  });

  const baseDto = {
    organizationId: 'org_1',
    name: 'NPK Fertilizer',
    category: 'FERTILIZER',
    unit: 'kg',
    quantity: 100,
  };

  describe('createItem', () => {
    it('creates an inventory item after validating field and supplier', async () => {
      prisma.inventoryItem.create.mockResolvedValue({ id: 'item_1' });

      const result = await service.createItem(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.inventoryItem.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: 'org_1',
            name: 'NPK Fertilizer',
            category: 'FERTILIZER',
            quantity: 100,
          }),
        }),
      );
      expect(result).toEqual({ id: 'item_1' });
    });

    it('throws when field does not belong to organization', async () => {
      prisma.field.findUnique.mockResolvedValue({ id: 'field_1', farm: { organizationId: 'org_2' } });

      await expect(service.createItem({ ...baseDto, fieldId: 'field_1' }, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('listItems', () => {
    it('lists inventory items with low stock detection', async () => {
      prisma.inventoryItem.findMany.mockResolvedValue([
        { id: 'item_1', name: 'Item 1', quantity: 5, minThreshold: 10, unit: 'kg' },
      ]);
      prisma.inventoryItem.count.mockResolvedValue(1);

      const result = await service.listItems(
        { organizationId: 'org_1', lowStockOnly: true },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.lowStockCount).toBe(1);
      expect(result.lowStockItems[0].shortage).toBeUndefined();
    });
  });

  describe('getItem', () => {
    it('returns an inventory item after membership check', async () => {
      const item = { id: 'item_1', organizationId: 'org_1' };
      prisma.inventoryItem.findUnique.mockResolvedValue(item);

      const result = await service.getItem('item_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual(item);
    });

    it('throws NotFoundException when item does not exist', async () => {
      prisma.inventoryItem.findUnique.mockResolvedValue(null);

      await expect(service.getItem('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteItem', () => {
    it('throws when item has associated movements', async () => {
      const item = { id: 'item_1', organizationId: 'org_1' };
      prisma.inventoryItem.findUnique.mockResolvedValue(item);
      prisma.inventoryMovement.count.mockResolvedValue(2);

      await expect(service.deleteItem('item_1', 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('deletes item with no movements', async () => {
      const item = { id: 'item_1', organizationId: 'org_1' };
      prisma.inventoryItem.findUnique.mockResolvedValue(item);
      prisma.inventoryMovement.count.mockResolvedValue(0);
      prisma.inventoryItem.delete.mockResolvedValue(item);

      const result = await service.deleteItem('item_1', 'user_1');

      expect(prisma.inventoryItem.delete).toHaveBeenCalledWith({ where: { id: 'item_1' } });
      expect(result).toEqual(item);
    });
  });

  describe('createMovement', () => {
    it('creates an IN movement and updates item quantity', async () => {
      const item = { id: 'item_1', organizationId: 'org_1', quantity: 100 };
      prisma.inventoryItem.findUnique.mockResolvedValue(item);
      prisma.inventoryMovement.create.mockResolvedValue({ id: 'mov_1' });
      prisma.inventoryItem.update.mockResolvedValue({ ...item, quantity: 150 });

      const result = await service.createMovement(
        { organizationId: 'org_1', inventoryItemId: 'item_1', type: 'IN', quantity: 50 },
        'user_1',
      );

      expect(prisma.inventoryItem.update).toHaveBeenCalledWith({
        where: { id: 'item_1' },
        data: { quantity: 150 },
      });
      expect(result).toEqual({ id: 'mov_1' });
    });

    it('throws when OUT movement would result in negative stock', async () => {
      const item = { id: 'item_1', organizationId: 'org_1', quantity: 10 };
      prisma.inventoryItem.findUnique.mockResolvedValue(item);

      await expect(
        service.createMovement({ organizationId: 'org_1', inventoryItemId: 'item_1', type: 'OUT', quantity: 50 }, 'user_1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getLowStockItems', () => {
    it('returns items below their min threshold', async () => {
      prisma.inventoryItem.findMany.mockResolvedValue([
        { id: 'item_1', name: 'Item 1', quantity: 5, minThreshold: 10, unit: 'kg', category: 'FERTILIZER', field: null, supplier: null },
      ]);

      const result = await service.getLowStockItems('org_1', 'user_1');

      expect(result.length).toBe(1);
      expect(result[0].shortage).toBe(5);
    });
  });

  describe('getInventoryValuation', () => {
    it('calculates total inventory value by category', async () => {
      prisma.inventoryItem.findMany.mockResolvedValue([
        { id: 'item_1', name: 'Item 1', quantity: 10, costPerUnit: 100, category: 'FERTILIZER' },
        { id: 'item_2', name: 'Item 2', quantity: 5, costPerUnit: 200, category: 'SEEDS' },
      ]);

      const result = await service.getInventoryValuation('org_1', 'user_1');

      expect(result.totalValue).toBe(2000);
      expect(result.itemCount).toBe(2);
      expect(result.byCategory['FERTILIZER'].value).toBe(1000);
      expect(result.byCategory['SEEDS'].value).toBe(1000);
    });
  });
});
