import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateInventoryItemDto {
  organizationId: string;
  fieldId?: string;
  supplierId?: string;
  name: string;
  category: string;
  quantity?: number;
  unit: string;
  minThreshold?: number;
  costPerUnit?: number;
}

export interface UpdateInventoryItemDto {
  name?: string;
  category?: string;
  quantity?: number;
  unit?: string;
  minThreshold?: number;
  costPerUnit?: number;
  supplierId?: string;
  fieldId?: string;
}

export interface CreateInventoryMovementDto {
  organizationId: string;
  inventoryItemId: string;
  type: string;
  quantity: number;
  unitCost?: number;
  purchaseOrderId?: string;
  referenceId?: string;
  notes?: string;
}

export interface InventoryFilters {
  organizationId: string;
  fieldId?: string;
  category?: string;
  supplierId?: string;
  lowStockOnly?: boolean;
  page?: number;
  limit?: number;
}

export interface InventoryMovementFilters {
  organizationId: string;
  inventoryItemId?: string;
  type?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  page?: number;
  limit?: number;
}

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async createItem(dto: CreateInventoryItemDto, userId: string) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    if (dto.fieldId) {
      const field = await this.prisma.field.findUnique({
        where: { id: dto.fieldId },
        include: { farm: true },
      });
      if (!field || field.farm.organizationId !== dto.organizationId) {
        throw new BadRequestException('Invalid field for this organization.');
      }
    }

    if (dto.supplierId) {
      const supplier = await this.prisma.supplier.findUnique({
        where: { id: dto.supplierId },
      });
      if (!supplier || supplier.organizationId !== dto.organizationId) {
        throw new BadRequestException('Invalid supplier for this organization.');
      }
    }

    return this.prisma.inventoryItem.create({
      data: {
        organizationId: dto.organizationId,
        fieldId: dto.fieldId ?? null,
        supplierId: dto.supplierId ?? null,
        name: dto.name,
        category: dto.category,
        quantity: dto.quantity ?? 0,
        unit: dto.unit,
        minThreshold: dto.minThreshold ?? null,
        costPerUnit: dto.costPerUnit ?? null,
      },
    });
  }

  async listItems(filters: InventoryFilters, userId: string) {
    await this.organizationAccess.requireMembership(
      filters.organizationId,
      userId,
    );

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId: filters.organizationId,
    };

    if (filters.fieldId) where.fieldId = filters.fieldId;
    if (filters.category) where.category = filters.category;
    if (filters.supplierId) where.supplierId = filters.supplierId;

    const [items, total] = await this.prisma.$transaction(async (tx) => {
      const [items, total] = await Promise.all([
        tx.inventoryItem.findMany({
          where,
          orderBy: { name: 'asc' },
          skip,
          take: limit,
          include: {
            field: { select: { id: true, name: true, fieldCode: true } },
            supplier: { select: { id: true, name: true } },
          },
        }),
        tx.inventoryItem.count({ where }),
      ]);
      return [items, total];
    });

    const lowStockItems = items.filter(
      (i: any) =>
        i.minThreshold !== null &&
        i.minThreshold !== undefined &&
        Number(i.quantity) <= Number(i.minThreshold),
    );

    return {
      items,
      lowStockCount: lowStockItems.length,
      lowStockItems: lowStockItems.map((i: any) => ({
        id: i.id,
        name: i.name,
        quantity: Number(i.quantity),
        unit: i.unit,
        minThreshold: i.minThreshold ? Number(i.minThreshold) : undefined,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getItem(itemId: string, userId: string) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: itemId },
      include: {
        field: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
      },
    });

    if (!item) {
      throw new NotFoundException('Inventory item not found.');
    }

    await this.organizationAccess.requireMembership(
      item.organizationId,
      userId,
    );

    return item;
  }

  async updateItem(
    itemId: string,
    dto: UpdateInventoryItemDto,
    userId: string,
  ) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      throw new NotFoundException('Inventory item not found.');
    }

    await this.organizationAccess.requireMembership(
      item.organizationId,
      userId,
    );

    return this.prisma.inventoryItem.update({
      where: { id: itemId },
      data: {
        name: dto.name,
        category: dto.category,
        quantity: dto.quantity,
        unit: dto.unit,
        minThreshold: dto.minThreshold ?? undefined,
        costPerUnit: dto.costPerUnit ?? undefined,
        supplierId: dto.supplierId ?? undefined,
        fieldId: dto.fieldId ?? undefined,
      },
    });
  }

  async deleteItem(itemId: string, userId: string) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      throw new NotFoundException('Inventory item not found.');
    }

    await this.organizationAccess.requireMembership(
      item.organizationId,
      userId,
    );

    const movements = await this.prisma.inventoryMovement.count({
      where: { inventoryItemId: itemId },
    });

    if (movements > 0) {
      throw new BadRequestException(
        'Cannot delete inventory item with associated movements.',
      );
    }

    return this.prisma.inventoryItem.delete({
      where: { id: itemId },
    });
  }

  async createMovement(dto: CreateInventoryMovementDto, userId: string) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: dto.inventoryItemId },
    });

    if (!item || item.organizationId !== dto.organizationId) {
      throw new BadRequestException(
        'Invalid inventory item for this organization.',
      );
    }

    if (dto.purchaseOrderId) {
      const po = await this.prisma.purchaseOrder.findUnique({
        where: { id: dto.purchaseOrderId },
      });
      if (!po || po.organizationId !== dto.organizationId) {
        throw new BadRequestException(
          'Invalid purchase order for this organization.',
        );
      }
    }

    const quantity = Number(dto.quantity);
    let newQuantity = Number(item.quantity);

    if (dto.type === 'IN') {
      newQuantity += quantity;
    } else if (dto.type === 'OUT') {
      if (newQuantity - quantity < 0) {
        throw new BadRequestException('Insufficient stock for OUT movement.');
      }
      newQuantity -= quantity;
    } else if (dto.type === 'ADJUSTMENT') {
      newQuantity = quantity;
    } else {
      throw new BadRequestException(
        `Invalid movement type: ${dto.type}. Use IN, OUT, or ADJUSTMENT.`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const movement = await tx.inventoryMovement.create({
        data: {
          organizationId: dto.organizationId,
          inventoryItemId: dto.inventoryItemId,
          type: dto.type,
          quantity: dto.quantity,
          unitCost: dto.unitCost ?? null,
          purchaseOrderId: dto.purchaseOrderId ?? null,
          referenceId: dto.referenceId ?? null,
          notes: dto.notes ?? null,
        },
      });

      await tx.inventoryItem.update({
        where: { id: dto.inventoryItemId },
        data: { quantity: newQuantity },
      });

      return movement;
    });
  }

  async listMovements(filters: InventoryMovementFilters, userId: string) {
    await this.organizationAccess.requireMembership(
      filters.organizationId,
      userId,
    );

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId: filters.organizationId,
    };

    if (filters.inventoryItemId) where.inventoryItemId = filters.inventoryItemId;
    if (filters.type) where.type = filters.type;

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate)
        where.createdAt.gte = new Date(filters.startDate);
      if (filters.endDate)
        where.createdAt.lte = new Date(filters.endDate);
    }

    const [movements, total] = await this.prisma.$transaction(async (tx) => {
      const [movements, total] = await Promise.all([
        tx.inventoryMovement.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            inventoryItem: {
              select: { id: true, name: true, unit: true },
            },
          },
        }),
        tx.inventoryMovement.count({ where }),
      ]);
      return [movements, total];
    });

    return {
      movements,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getLowStockItems(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const items = await this.prisma.inventoryItem.findMany({
      where: {
        organizationId,
        minThreshold: { not: null },
      },
      include: {
        field: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
      },
    });

    return items
      .filter(
        (i: any) =>
          i.minThreshold !== null &&
          i.minThreshold !== undefined &&
          Number(i.quantity) <= Number(i.minThreshold),
      )
      .map((i: any) => ({
        id: i.id,
        name: i.name,
        category: i.category,
        quantity: Number(i.quantity),
        unit: i.unit,
        minThreshold: Number(i.minThreshold),
        field: i.field,
        supplier: i.supplier,
        shortage: Number(i.minThreshold) - Number(i.quantity),
      }));
  }

  async getInventoryValuation(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const items = await this.prisma.inventoryItem.findMany({
      where: { organizationId },
    });

    const totalValue = items.reduce((sum: number, i: any) => {
      const qty = Number(i.quantity);
      const cost = Number(i.costPerUnit ?? 0);
      return sum + qty * cost;
    }, 0);

    const byCategory = items.reduce(
      (acc: Record<string, { quantity: number; value: number; itemCount: number }>, i: any) => {
      const cat = i.category;
      const qty = Number(i.quantity);
      const cost = Number(i.costPerUnit ?? 0);
      if (!acc[cat]) acc[cat] = { quantity: 0, value: 0, itemCount: 0 };
      acc[cat].quantity += qty;
      acc[cat].value += qty * cost;
      acc[cat].itemCount += 1;
      return acc;
    }, {} as Record<string, { quantity: number; value: number; itemCount: number }>);

    return {
      totalValue,
      itemCount: items.length,
      byCategory,
    };
  }
}
