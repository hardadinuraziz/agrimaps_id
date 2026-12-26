import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateSupplierDto {
  organizationId: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  taxId?: string;
  status?: string;
  notes?: string;
}

export interface UpdateSupplierDto {
  name?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  taxId?: string;
  status?: string;
  notes?: string;
}

export interface SupplierFilters {
  organizationId: string;
  status?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class SupplierService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreateSupplierDto, userId: string) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    const existing = await this.prisma.supplier.findFirst({
      where: {
        organizationId: dto.organizationId,
        name: dto.name,
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Supplier '${dto.name}' already exists in this organization.`,
      );
    }

    return this.prisma.supplier.create({
      data: {
        organizationId: dto.organizationId,
        name: dto.name,
        contactPerson: dto.contactPerson ?? null,
        phone: dto.phone ?? null,
        email: dto.email ?? null,
        address: dto.address ?? null,
        taxId: dto.taxId ?? null,
        status: dto.status ?? 'ACTIVE',
        notes: dto.notes ?? null,
      },
    });
  }

  async list(filters: SupplierFilters, userId: string) {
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

    if (filters.status) where.status = filters.status;

    const [suppliers, total] = await this.prisma.$transaction(async (tx) => {
      const [suppliers, total] = await Promise.all([
        tx.supplier.findMany({
          where,
          orderBy: { name: 'asc' },
          skip,
          take: limit,
          include: {
            _count: {
              select: {
                inventoryItems: true,
                purchaseOrders: true,
              },
            },
          },
        }),
        tx.supplier.count({ where }),
      ]);
      return [suppliers, total];
    });

    return {
      suppliers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOne(supplierId: string, userId: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: supplierId },
      include: {
        inventoryItems: {
          select: { id: true, name: true, category: true, quantity: true, unit: true },
        },
        purchaseOrders: {
          select: { id: true, poNumber: true, status: true, orderDate: true },
        },
      },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier not found.');
    }

    await this.organizationAccess.requireMembership(
      supplier.organizationId,
      userId,
    );

    return supplier;
  }

  async update(
    supplierId: string,
    dto: UpdateSupplierDto,
    userId: string,
  ) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: supplierId },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier not found.');
    }

    await this.organizationAccess.requireMembership(
      supplier.organizationId,
      userId,
    );

    return this.prisma.supplier.update({
      where: { id: supplierId },
      data: {
        name: dto.name,
        contactPerson: dto.contactPerson ?? undefined,
        phone: dto.phone ?? undefined,
        email: dto.email ?? undefined,
        address: dto.address ?? undefined,
        taxId: dto.taxId ?? undefined,
        status: dto.status ?? undefined,
        notes: dto.notes ?? undefined,
      },
    });
  }

  async deleteSupplier(supplierId: string, userId: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: supplierId },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier not found.');
    }

    await this.organizationAccess.requireMembership(
      supplier.organizationId,
      userId,
    );

    const itemCount = await this.prisma.inventoryItem.count({
      where: { supplierId },
    });
    const poCount = await this.prisma.purchaseOrder.count({
      where: { supplierId },
    });

    if (itemCount > 0 || poCount > 0) {
      throw new BadRequestException(
        'Cannot delete supplier with associated inventory items or purchase orders.',
      );
    }

    return this.prisma.supplier.delete({
      where: { id: supplierId },
    });
  }
}
