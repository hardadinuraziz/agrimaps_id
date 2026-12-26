import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreatePurchaseOrderDto {
  organizationId: string;
  supplierId: string;
  poNumber: string;
  expectedDelivery?: string | Date;
  notes?: string;
  createdById?: string;
}

export interface UpdatePurchaseOrderDto {
  supplierId?: string;
  expectedDelivery?: string | Date;
  receivedDate?: string | Date;
  notes?: string;
}

export interface CreatePurchaseOrderItemDto {
  purchaseOrderId: string;
  inventoryItemId?: string;
  itemName: string;
  category: string;
  quantityOrdered: number;
  quantityReceived?: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  notes?: string;
}

export interface ReceivePurchaseOrderDto {
  receivedItems: Array<{
    itemId: string;
    quantityReceived: number;
  }>;
}

export interface PurchaseOrderFilters {
  organizationId: string;
  supplierId?: string;
  status?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class PurchaseOrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreatePurchaseOrderDto, userId: string) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    const supplier = await this.prisma.supplier.findUnique({
      where: { id: dto.supplierId },
    });
    if (!supplier || supplier.organizationId !== dto.organizationId) {
      throw new BadRequestException('Invalid supplier for this organization.');
    }

    const existing = await this.prisma.purchaseOrder.findUnique({
      where: { poNumber: dto.poNumber },
    });
    if (existing) {
      throw new BadRequestException(
        `Purchase order number '${dto.poNumber}' already exists.`,
      );
    }

    return this.prisma.purchaseOrder.create({
      data: {
        organizationId: dto.organizationId,
        supplierId: dto.supplierId,
        poNumber: dto.poNumber,
        status: 'DRAFT',
        expectedDelivery: dto.expectedDelivery
          ? new Date(dto.expectedDelivery)
          : null,
        notes: dto.notes ?? null,
        createdById: dto.createdById ?? null,
      },
    });
  }

  async list(filters: PurchaseOrderFilters, userId: string) {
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

    if (filters.supplierId) where.supplierId = filters.supplierId;
    if (filters.status) where.status = filters.status;

    const [pos, total] = await this.prisma.$transaction(async (tx) => {
      const [pos, total] = await Promise.all([
        tx.purchaseOrder.findMany({
          where,
          orderBy: { orderDate: 'desc' },
          skip,
          take: limit,
          include: {
            supplier: { select: { id: true, name: true } },
            items: {
              select: {
                id: true,
                itemName: true,
                quantityOrdered: true,
                quantityReceived: true,
                unit: true,
                unitCost: true,
                totalCost: true,
              },
            },
            createdBy: { select: { id: true, name: true, email: true } },
          },
        }),
        tx.purchaseOrder.count({ where }),
      ]);
      return [pos, total];
    });

    return {
      purchaseOrders: pos,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOne(poId: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        supplier: true,
        items: true,
        createdBy: true,
      },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.organizationAccess.requireMembership(
      po.organizationId,
      userId,
    );

    return po;
  }

  async update(poId: string, dto: UpdatePurchaseOrderDto, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: poId },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.organizationAccess.requireMembership(
      po.organizationId,
      userId,
    );

    if (po.status === 'RECEIVED') {
      throw new BadRequestException(
        'Cannot update a received purchase order.',
      );
    }

    const updateData: any = {
      supplierId: dto.supplierId,
      expectedDelivery: dto.expectedDelivery
        ? new Date(dto.expectedDelivery)
        : undefined,
      notes: dto.notes ?? undefined,
    };

    if (dto.receivedDate) {
      updateData.receivedDate = new Date(dto.receivedDate);
    }

    return this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: updateData,
    });
  }

  async deletePurchaseOrder(poId: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: poId },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.organizationAccess.requireMembership(
      po.organizationId,
      userId,
    );

    if (po.status !== 'DRAFT' && po.status !== 'CANCELLED') {
      throw new BadRequestException(
        'Can only delete draft or cancelled purchase orders.',
      );
    }

    return this.prisma.purchaseOrder.delete({
      where: { id: poId },
    });
  }

  async addItem(dto: CreatePurchaseOrderItemDto, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: dto.purchaseOrderId },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.organizationAccess.requireMembership(
      po.organizationId,
      userId,
    );

    if (po.status !== 'DRAFT' && po.status !== 'SUBMITTED') {
      throw new BadRequestException(
        'Can only add items to draft or submitted purchase orders.',
      );
    }

    if (dto.inventoryItemId) {
      const item = await this.prisma.inventoryItem.findUnique({
        where: { id: dto.inventoryItemId },
      });
      if (!item || item.organizationId !== po.organizationId) {
        throw new BadRequestException(
          'Invalid inventory item for this organization.',
        );
      }
    }

    return this.prisma.purchaseOrderItem.create({
      data: {
        purchaseOrderId: dto.purchaseOrderId,
        inventoryItemId: dto.inventoryItemId ?? null,
        itemName: dto.itemName,
        category: dto.category,
        quantityOrdered: dto.quantityOrdered,
        quantityReceived: dto.quantityReceived ?? null,
        unit: dto.unit,
        unitCost: dto.unitCost,
        totalCost: dto.totalCost,
        notes: dto.notes ?? null,
      },
    });
  }

  async receive(poId: string, dto: ReceivePurchaseOrderDto, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: { items: true },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.organizationAccess.requireMembership(
      po.organizationId,
      userId,
    );

    if (po.status === 'RECEIVED') {
      throw new BadRequestException('Purchase order already fully received.');
    }

    if (po.status === 'CANCELLED') {
      throw new BadRequestException('Cannot receive a cancelled purchase order.');
    }

    return this.prisma.$transaction(async (tx) => {
      let allReceived = true;
      let totalAmount = 0;

      for (const received of dto.receivedItems) {
        const item = await tx.purchaseOrderItem.findUnique({
          where: { id: received.itemId },
        });

        if (!item || item.purchaseOrderId !== poId) {
          throw new NotFoundException(
            `Purchase order item ${received.itemId} not found.`,
          );
        }

        const prevReceived = Number(item.quantityReceived ?? 0);
        const newReceived = prevReceived + received.quantityReceived;

        if (newReceived > Number(item.quantityOrdered)) {
          throw new BadRequestException(
            `Received quantity exceeds ordered quantity for item ${item.itemName}.`,
          );
        }

        await tx.purchaseOrderItem.update({
          where: { id: received.itemId },
          data: { quantityReceived: newReceived },
        });

        if (newReceived < Number(item.quantityOrdered)) {
          allReceived = false;
        }

        totalAmount += Number(item.totalCost);
      }

      const newStatus = allReceived ? 'RECEIVED' : 'PARTIALLY_RECEIVED';

      const updatedPo = await tx.purchaseOrder.update({
        where: { id: poId },
        data: {
          status: newStatus,
          receivedDate: allReceived ? new Date() : null,
          totalAmount,
        },
      });

      for (const received of dto.receivedItems) {
        const item = await tx.purchaseOrderItem.findUnique({
          where: { id: received.itemId },
        });

        if (item.inventoryItemId) {
          const invItem = await tx.inventoryItem.findUnique({
            where: { id: item.inventoryItemId },
          });
          if (invItem) {
            await tx.inventoryItem.update({
              where: { id: item.inventoryItemId },
              data: {
                quantity: {
                  increment: received.quantityReceived,
                },
              },
            });

            await tx.inventoryMovement.create({
              data: {
                organizationId: po.organizationId,
                inventoryItemId: item.inventoryItemId,
                type: 'IN',
                quantity: received.quantityReceived,
                unitCost: item.unitCost,
                purchaseOrderId: poId,
                referenceId: po.poNumber,
                notes: `Received from PO ${po.poNumber}`,
              },
            });
          }
        }
      }

      return updatedPo;
    });
  }

  async submit(poId: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: poId },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.organizationAccess.requireMembership(
      po.organizationId,
      userId,
    );

    if (po.status !== 'DRAFT') {
      throw new BadRequestException(
        'Can only submit draft purchase orders.',
      );
    }

    const itemCount = await this.prisma.purchaseOrderItem.count({
      where: { purchaseOrderId: poId },
    });

    if (itemCount === 0) {
      throw new BadRequestException(
        'Cannot submit purchase order without items.',
      );
    }

    return this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: { status: 'SUBMITTED' },
    });
  }

  async approve(poId: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: poId },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.organizationAccess.requireMembership(
      po.organizationId,
      userId,
    );

    if (po.status !== 'SUBMITTED') {
      throw new BadRequestException(
        'Can only approve submitted purchase orders.',
      );
    }

    return this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: { status: 'APPROVED' },
    });
  }

  async cancel(poId: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: poId },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.organizationAccess.requireMembership(
      po.organizationId,
      userId,
    );

    if (po.status === 'RECEIVED') {
      throw new BadRequestException(
        'Cannot cancel a received purchase order.',
      );
    }

    return this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: { status: 'CANCELLED' },
    });
  }

  async getStats(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const [total, byStatus, totalValue] = await this.prisma.$transaction(async (tx) => {
      const [total, byStatus, totalValue] = await Promise.all([
        tx.purchaseOrder.count({ where: { organizationId } }),
        tx.purchaseOrder.groupBy({
          by: ['status'],
          where: { organizationId },
          _count: { id: true },
        }),
        tx.purchaseOrder.aggregate({
          where: {
            organizationId,
            status: 'RECEIVED',
          },
          _sum: { totalAmount: true },
        }),
      ]);
      return [total, byStatus, totalValue];
    });

    return {
      total,
      byStatus: byStatus.reduce(
        (acc: Record<string, number>, b: any) => {
          acc[b.status] = b._count.id;
          return acc;
        },
        {} as Record<string, number>,
      ),
      totalReceivedValue: Number(totalValue._sum.totalAmount ?? 0),
    };
  }
}
