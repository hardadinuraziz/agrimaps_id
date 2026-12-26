import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SupplierService } from './supplier.service.js';

describe('SupplierService', () => {
  let service: SupplierService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      supplier: {
        create: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      inventoryItem: { count: vi.fn() },
      purchaseOrder: { count: vi.fn() },
      $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(prisma)),
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new SupplierService(prisma, access as never);
  });

  const baseDto = {
    organizationId: 'org_1',
    name: 'Agro Supply Co',
    contactPerson: 'John Doe',
    phone: '08123456789',
    email: 'john@agro.com',
  };

  describe('create', () => {
    it('creates a supplier after checking for duplicates', async () => {
      prisma.supplier.findFirst.mockResolvedValue(null);
      prisma.supplier.create.mockResolvedValue({ id: 'supplier_1' });

      const result = await service.create(baseDto, 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.supplier.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: 'org_1',
            name: 'Agro Supply Co',
            status: 'ACTIVE',
          }),
        }),
      );
      expect(result).toEqual({ id: 'supplier_1' });
    });

    it('throws when supplier name already exists', async () => {
      prisma.supplier.findFirst.mockResolvedValue({ id: 'supplier_existing' });

      await expect(service.create(baseDto, 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('list', () => {
    it('lists suppliers with pagination', async () => {
      prisma.supplier.findMany.mockResolvedValue([{ id: 'supplier_1' }]);
      prisma.supplier.count.mockResolvedValue(1);

      const result = await service.list(
        { organizationId: 'org_1', page: 1, limit: 10 },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.suppliers).toEqual([{ id: 'supplier_1' }]);
      expect(result.pagination.total).toBe(1);
    });
  });

  describe('getOne', () => {
    it('returns a supplier with relations after membership check', async () => {
      const supplier = { id: 'supplier_1', organizationId: 'org_1' };
      prisma.supplier.findUnique.mockResolvedValue(supplier);

      const result = await service.getOne('supplier_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result).toEqual(supplier);
    });

    it('throws NotFoundException when supplier does not exist', async () => {
      prisma.supplier.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteSupplier', () => {
    it('throws when supplier has associated inventory or purchase orders', async () => {
      const supplier = { id: 'supplier_1', organizationId: 'org_1' };
      prisma.supplier.findUnique.mockResolvedValue(supplier);
      prisma.inventoryItem.count.mockResolvedValue(2);

      await expect(service.deleteSupplier('supplier_1', 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('deletes supplier with no associations', async () => {
      const supplier = { id: 'supplier_1', organizationId: 'org_1' };
      prisma.supplier.findUnique.mockResolvedValue(supplier);
      prisma.inventoryItem.count.mockResolvedValue(0);
      prisma.purchaseOrder.count.mockResolvedValue(0);
      prisma.supplier.delete.mockResolvedValue(supplier);

      const result = await service.deleteSupplier('supplier_1', 'user_1');

      expect(prisma.supplier.delete).toHaveBeenCalledWith({ where: { id: 'supplier_1' } });
      expect(result).toEqual(supplier);
    });
  });
});
