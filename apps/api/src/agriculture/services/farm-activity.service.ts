import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import { InventoryService } from './inventory.service.js';

export interface CreateFarmActivityDto {
  organizationId: string;
  farmId: string;
  fieldId?: string;
  cropCycleId?: string;
  category: string;
  activityDate: string | Date;
  responsibleUserId: string;
  description?: string;
  inputMaterials?: any;
  quantity?: number;
  unit?: string;
  laborHours?: number;
  laborCost?: number;
  attachments?: any;
  evidenceUrl?: string;
}

export interface UpdateFarmActivityDto {
  category?: string;
  activityDate?: string | Date;
  description?: string;
  inputMaterials?: any;
  quantity?: number;
  unit?: string;
  laborHours?: number;
  laborCost?: number;
  attachments?: any;
  evidenceUrl?: string;
}

export interface FarmActivityFilters {
  organizationId: string;
  farmId?: string;
  fieldId?: string;
  cropCycleId?: string;
  category?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  responsibleUserId?: string;
  page?: number;
  limit?: number;
}

interface InputMaterialItem {
  inventoryItemId: string;
  quantity: number;
  unit?: string;
}

@Injectable()
export class FarmActivityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly inventory: InventoryService,
  ) {}

  async create(dto: CreateFarmActivityDto, userId: string) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    const farm = await this.prisma.farm.findUnique({
      where: { id: dto.farmId },
    });
    if (!farm || farm.organizationId !== dto.organizationId) {
      throw new BadRequestException('Invalid farm for this organization.');
    }

    if (dto.fieldId) {
      const field = await this.prisma.field.findUnique({
        where: { id: dto.fieldId },
      });
      if (!field || field.farmId !== dto.farmId) {
        throw new BadRequestException('Invalid field for this farm.');
      }
    }

    if (dto.cropCycleId) {
      const cycle = await this.prisma.cropCycle.findUnique({
        where: { id: dto.cropCycleId },
      });
      if (!cycle || cycle.farmId !== dto.farmId) {
        throw new BadRequestException('Invalid crop cycle for this farm.');
      }
    }

    const responsibleUser = await this.prisma.user.findUnique({
      where: { id: dto.responsibleUserId },
    });
    if (!responsibleUser) {
      throw new NotFoundException('Responsible user not found.');
    }

    return this.prisma.$transaction(async (tx) => {
      const activity = await tx.farmActivity.create({
        data: {
          organizationId: dto.organizationId,
          farmId: dto.farmId,
          fieldId: dto.fieldId ?? null,
          cropCycleId: dto.cropCycleId ?? null,
          category: dto.category,
          activityDate: new Date(dto.activityDate),
          responsibleUserId: dto.responsibleUserId,
          description: dto.description ?? null,
          inputMaterials: dto.inputMaterials ?? {},
          quantity: dto.quantity ?? null,
          unit: dto.unit ?? null,
          laborHours: dto.laborHours ?? null,
          laborCost: dto.laborCost ?? null,
          attachments: dto.attachments ?? [],
          evidenceUrl: dto.evidenceUrl ?? null,
        },
      });

      const materials = this.parseInputMaterials(dto.inputMaterials);
      for (const material of materials) {
        const inventoryItem = await tx.inventoryItem.findUnique({
          where: { id: material.inventoryItemId },
        });

        if (!inventoryItem) {
          throw new BadRequestException(
            `Inventory item ${material.inventoryItemId} not found.`,
          );
        }

        if (
          inventoryItem.fieldId &&
          dto.fieldId &&
          inventoryItem.fieldId !== dto.fieldId
        ) {
          throw new BadRequestException(
            `Inventory item ${material.inventoryItemId} belongs to a different field.`,
          );
        }

        await tx.inventoryMovement.create({
          data: {
            inventoryItemId: material.inventoryItemId,
            organizationId: dto.organizationId,
            type: 'OUT',
            quantity: material.quantity,
            unitCost: inventoryItem.costPerUnit
              ? Number(inventoryItem.costPerUnit)
              : null,
            referenceId: activity.id,
            notes: `Used for ${dto.category} activity: ${activity.id}`,
          },
        });

        await tx.inventoryItem.update({
          where: { id: material.inventoryItemId },
          data: {
            quantity: {
              decrement: material.quantity,
            },
          },
        });
      }

      return activity;
    });
  }

  async list(
    filters: FarmActivityFilters,
    userId: string,
  ) {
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

    if (filters.farmId) where.farmId = filters.farmId;
    if (filters.fieldId) where.fieldId = filters.fieldId;
    if (filters.cropCycleId) where.cropCycleId = filters.cropCycleId;
    if (filters.category) where.category = filters.category;
    if (filters.responsibleUserId)
      where.responsibleUserId = filters.responsibleUserId;

    if (filters.startDate || filters.endDate) {
      where.activityDate = {};
      if (filters.startDate)
        where.activityDate.gte = new Date(filters.startDate);
      if (filters.endDate)
        where.activityDate.lte = new Date(filters.endDate);
    }

    const [activities, total] = await this.prisma.$transaction(async (tx) => {
      const [activities, total] = await Promise.all([
        tx.farmActivity.findMany({
          where,
          orderBy: { activityDate: 'desc' },
          skip,
          take: limit,
          include: {
            field: { select: { id: true, name: true, fieldCode: true } },
            cropCycle: { select: { id: true, name: true } },
          },
        }),
        tx.farmActivity.count({ where }),
      ]);
      return [activities, total];
    });

    return {
      activities,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOne(activityId: string, userId: string) {
    const activity = await this.prisma.farmActivity.findUnique({
      where: { id: activityId },
      include: {
        field: true,
        cropCycle: true,
      },
    });

    if (!activity) {
      throw new NotFoundException('Farm activity not found.');
    }

    await this.organizationAccess.requireMembership(
      activity.organizationId,
      userId,
    );

    return activity;
  }

  async update(
    activityId: string,
    dto: UpdateFarmActivityDto,
    userId: string,
  ) {
    const activity = await this.prisma.farmActivity.findUnique({
      where: { id: activityId },
    });

    if (!activity) {
      throw new NotFoundException('Farm activity not found.');
    }

    await this.organizationAccess.requireMembership(
      activity.organizationId,
      userId,
    );

    return this.prisma.farmActivity.update({
      where: { id: activityId },
      data: {
        category: dto.category,
        activityDate: dto.activityDate ? new Date(dto.activityDate) : undefined,
        description: dto.description ?? undefined,
        inputMaterials: dto.inputMaterials ?? undefined,
        quantity: dto.quantity ?? undefined,
        unit: dto.unit ?? undefined,
        laborHours: dto.laborHours ?? undefined,
        laborCost: dto.laborCost ?? undefined,
        attachments: dto.attachments ?? undefined,
        evidenceUrl: dto.evidenceUrl ?? undefined,
      },
    });
  }

  async deleteActivity(activityId: string, userId: string) {
    const activity = await this.prisma.farmActivity.findUnique({
      where: { id: activityId },
    });

    if (!activity) {
      throw new NotFoundException('Farm activity not found.');
    }

    await this.organizationAccess.requireMembership(
      activity.organizationId,
      userId,
    );

    return this.prisma.farmActivity.delete({
      where: { id: activityId },
    });
  }

  private parseInputMaterials(inputMaterials: any): InputMaterialItem[] {
    if (!inputMaterials) return [];

    if (Array.isArray(inputMaterials)) {
      return inputMaterials
        .filter(
          (m: any) => m && m.inventoryItemId && m.quantity !== undefined,
        )
        .map((m: any) => ({
          inventoryItemId: m.inventoryItemId,
          quantity: Number(m.quantity),
          unit: m.unit,
        }));
    }

    if (typeof inputMaterials === 'object') {
      const items: InputMaterialItem[] = [];
      for (const [, value] of Object.entries(inputMaterials)) {
        const mat = value as any;
        if (mat && typeof mat === 'object' && mat.inventoryItemId) {
          items.push({
            inventoryItemId: mat.inventoryItemId,
            quantity: Number(mat.quantity ?? 0),
            unit: mat.unit,
          });
        }
      }
      return items;
    }

    return [];
  }
}
