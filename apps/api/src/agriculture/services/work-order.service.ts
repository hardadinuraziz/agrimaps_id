import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateWorkOrderDto {
  organizationId: string;
  fieldId?: string;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  scheduledDate?: string | Date;
  assignedToId?: string;
  cost?: number;
}

export interface UpdateWorkOrderDto {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  scheduledDate?: string | Date;
  completedDate?: string | Date;
  assignedToId?: string;
  cost?: number;
}

export interface WorkOrderFilters {
  organizationId: string;
  fieldId?: string;
  status?: string;
  priority?: string;
  assignedToId?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class WorkOrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreateWorkOrderDto, userId: string) {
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

    if (dto.assignedToId) {
      const user = await this.prisma.user.findUnique({
        where: { id: dto.assignedToId },
      });
      if (!user) {
        throw new NotFoundException('Assigned user not found.');
      }
    }

    return this.prisma.workOrder.create({
      data: {
        organizationId: dto.organizationId,
        fieldId: dto.fieldId ?? null,
        title: dto.title,
        description: dto.description ?? null,
        status: dto.status ?? 'OPEN',
        priority: dto.priority ?? 'MEDIUM',
        scheduledDate: dto.scheduledDate
          ? new Date(dto.scheduledDate)
          : null,
        assignedToId: dto.assignedToId ?? null,
        cost: dto.cost ?? null,
      },
    });
  }

  async list(filters: WorkOrderFilters, userId: string) {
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
    if (filters.status) where.status = filters.status;
    if (filters.priority) where.priority = filters.priority;
    if (filters.assignedToId) where.assignedToId = filters.assignedToId;

    const [workOrders, total] = await this.prisma.$transaction(async (tx) => {
      const [workOrders, total] = await Promise.all([
        tx.workOrder.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            field: { select: { id: true, name: true, fieldCode: true } },
            assignedTo: { select: { id: true, name: true, email: true } },
          },
        }),
        tx.workOrder.count({ where }),
      ]);
      return [workOrders, total];
    });

    return {
      workOrders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOne(workOrderId: string, userId: string) {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: {
        field: true,
        assignedTo: true,
      },
    });

    if (!workOrder) {
      throw new NotFoundException('Work order not found.');
    }

    await this.organizationAccess.requireMembership(
      workOrder.organizationId,
      userId,
    );

    return workOrder;
  }

  async update(
    workOrderId: string,
    dto: UpdateWorkOrderDto,
    userId: string,
  ) {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
    });

    if (!workOrder) {
      throw new NotFoundException('Work order not found.');
    }

    await this.organizationAccess.requireMembership(
      workOrder.organizationId,
      userId,
    );

    const updateData: any = {
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      scheduledDate: dto.scheduledDate
        ? new Date(dto.scheduledDate)
        : undefined,
      assignedToId: dto.assignedToId ?? undefined,
      cost: dto.cost,
    };

    if (dto.status === 'COMPLETED' && !workOrder.completedDate) {
      updateData.completedDate = new Date();
    } else if (dto.status !== 'COMPLETED' && dto.completedDate) {
      updateData.completedDate = new Date(dto.completedDate);
    } else if (dto.completedDate !== undefined) {
      updateData.completedDate = new Date(dto.completedDate);
    }

    return this.prisma.workOrder.update({
      where: { id: workOrderId },
      data: updateData,
    });
  }

  async deleteWorkOrder(workOrderId: string, userId: string) {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
    });

    if (!workOrder) {
      throw new NotFoundException('Work order not found.');
    }

    await this.organizationAccess.requireMembership(
      workOrder.organizationId,
      userId,
    );

    return this.prisma.workOrder.delete({
      where: { id: workOrderId },
    });
  }

  async getStats(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const [total, byStatus, byPriority] = await this.prisma.$transaction(async (tx) => {
      const [total, byStatus, byPriority] = await Promise.all([
        tx.workOrder.count({ where: { organizationId } }),
        tx.workOrder.groupBy({
          by: ['status'],
          where: { organizationId },
          _count: { id: true },
        }),
        tx.workOrder.groupBy({
          by: ['priority'],
          where: { organizationId },
          _count: { id: true },
        }),
      ]);
      return [total, byStatus, byPriority];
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
      byPriority: byPriority.reduce(
        (acc: Record<string, number>, b: any) => {
          acc[b.priority] = b._count.id;
          return acc;
        },
        {} as Record<string, number>,
      ),
    };
  }
}
