import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export const VALID_STAGE_TRANSITIONS: Record<string, string[]> = {
  LAND_PREPARATION: ['PLANTING', 'FIELD_RECOVERY'],
  PLANTING: ['GERMINATION', 'LAND_PREPARATION'],
  GERMINATION: ['VEGETATIVE_GROWTH', 'LAND_PREPARATION'],
  VEGETATIVE_GROWTH: ['FLOWERING', 'LAND_PREPARATION'],
  FLOWERING: ['FRUIT_DEVELOPMENT', 'LAND_PREPARATION'],
  FRUIT_DEVELOPMENT: ['HARVEST', 'LAND_PREPARATION'],
  HARVEST: ['POST_HARVEST', 'LAND_PREPARATION'],
  POST_HARVEST: ['FIELD_RECOVERY', 'LAND_PREPARATION'],
  FIELD_RECOVERY: ['LAND_PREPARATION', 'PLANTING'],
};

export interface CreateCropCycleDto {
  organizationId: string;
  farmId: string;
  fieldId: string;
  cropVarietyId?: string;
  name: string;
  plantingDate?: string | Date;
  expectedHarvest?: string | Date;
  status?: string;
  lifecycleStage?: string;
  areaHectares?: number;
  expectedYield?: number;
  yieldKg?: number;
  responsibleUserId?: string;
  notes?: string;
}

export interface UpdateCropCycleDto {
  name?: string;
  cropVarietyId?: string;
  plantingDate?: string | Date;
  expectedHarvest?: string | Date;
  actualHarvest?: string | Date;
  status?: string;
  lifecycleStage?: string;
  areaHectares?: number;
  expectedYield?: number;
  yieldKg?: number;
  responsibleUserId?: string;
  notes?: string;
}

export interface TransitionLifecycleStageDto {
  lifecycleStage: string;
}

@Injectable()
export class CropCycleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreateCropCycleDto, userId: string) {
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

    const field = await this.prisma.field.findUnique({
      where: { id: dto.fieldId },
    });
    if (!field || field.farmId !== dto.farmId) {
      throw new BadRequestException('Invalid field for this farm.');
    }

    if (dto.cropVarietyId) {
      const variety = await this.prisma.cropVariety.findUnique({
        where: { id: dto.cropVarietyId },
        include: { category: true },
      });
      if (!variety || variety.category.organizationId !== dto.organizationId) {
        throw new BadRequestException(
          'Invalid crop variety for this organization.',
        );
      }
    }

    const activeCycle = await this.prisma.cropCycle.findFirst({
      where: {
        fieldId: dto.fieldId,
        status: {
          in: ['PLANNED', 'PLANTING', 'GROWING', 'HARVESTING'],
        },
      },
    });

    if (activeCycle) {
      throw new BadRequestException(
        'Field already has an active crop cycle. Complete or cancel it before starting a new one.',
      );
    }

    return this.prisma.cropCycle.create({
      data: {
        organizationId: dto.organizationId,
        farmId: dto.farmId,
        fieldId: dto.fieldId,
        cropVarietyId: dto.cropVarietyId ?? null,
        name: dto.name,
        plantingDate: dto.plantingDate
          ? new Date(dto.plantingDate)
          : null,
        expectedHarvest: dto.expectedHarvest
          ? new Date(dto.expectedHarvest)
          : null,
        status: dto.status ?? 'PLANNED',
        lifecycleStage: dto.lifecycleStage ?? null,
        areaHectares: dto.areaHectares ?? null,
        expectedYield: dto.expectedYield ?? null,
        yieldKg: dto.yieldKg ?? null,
        responsibleUserId: dto.responsibleUserId ?? null,
        notes: dto.notes ?? null,
      },
    });
  }

  async list(
    organizationId: string,
    userId: string,
    fieldId?: string,
    status?: string,
  ) {
    await this.organizationAccess.requireMembership(
      organizationId,
      userId,
    );

    return this.prisma.cropCycle.findMany({
      where: {
        organizationId,
        ...(fieldId ? { fieldId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        field: {
          select: { id: true, name: true, fieldCode: true },
        },
        cropVariety: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getOne(cycleId: string, userId: string) {
    const cycle = await this.prisma.cropCycle.findUnique({
      where: { id: cycleId },
      include: {
        field: {
          include: { farm: true },
        },
        cropVariety: true,
      },
    });

    if (!cycle) {
      throw new NotFoundException('Crop cycle not found.');
    }

    await this.organizationAccess.requireMembership(
      cycle.organizationId,
      userId,
    );

    return cycle;
  }

  async update(
    cycleId: string,
    dto: UpdateCropCycleDto,
    userId: string,
  ) {
    const cycle = await this.prisma.cropCycle.findUnique({
      where: { id: cycleId },
    });

    if (!cycle) {
      throw new NotFoundException('Crop cycle not found.');
    }

    await this.organizationAccess.requireMembership(
      cycle.organizationId,
      userId,
    );

    return this.prisma.cropCycle.update({
      where: { id: cycleId },
      data: {
        name: dto.name,
        cropVarietyId: dto.cropVarietyId ?? undefined,
        plantingDate: dto.plantingDate ? new Date(dto.plantingDate) : undefined,
        expectedHarvest: dto.expectedHarvest
          ? new Date(dto.expectedHarvest)
          : undefined,
        actualHarvest: dto.actualHarvest
          ? new Date(dto.actualHarvest)
          : undefined,
        status: dto.status,
        lifecycleStage: dto.lifecycleStage ?? undefined,
        areaHectares: dto.areaHectares ?? undefined,
        expectedYield: dto.expectedYield ?? undefined,
        yieldKg: dto.yieldKg ?? undefined,
        responsibleUserId: dto.responsibleUserId ?? undefined,
        notes: dto.notes ?? undefined,
      },
    });
  }

  async deleteCycle(cycleId: string, userId: string) {
    const cycle = await this.prisma.cropCycle.findUnique({
      where: { id: cycleId },
    });

    if (!cycle) {
      throw new NotFoundException('Crop cycle not found.');
    }

    await this.organizationAccess.requireMembership(
      cycle.organizationId,
      userId,
    );

    const hasActivities = await this.prisma.farmActivity.count({
      where: { cropCycleId: cycleId },
    });
    const hasHarvests = await this.prisma.harvest.count({
      where: { cropCycleId: cycleId },
    });

    if (hasActivities > 0 || hasHarvests > 0) {
      throw new BadRequestException(
        'Cannot delete crop cycle with associated activities or harvests.',
      );
    }

    return this.prisma.cropCycle.delete({
      where: { id: cycleId },
    });
  }

  async transitionLifecycleStage(
    cycleId: string,
    dto: TransitionLifecycleStageDto,
    userId: string,
  ) {
    const cycle = await this.prisma.cropCycle.findUnique({
      where: { id: cycleId },
    });

    if (!cycle) {
      throw new NotFoundException('Crop cycle not found.');
    }

    await this.organizationAccess.requireMembership(
      cycle.organizationId,
      userId,
    );

    const currentStage = cycle.lifecycleStage || 'LAND_PREPARATION';
    const allowedTransitions = VALID_STAGE_TRANSITIONS[currentStage];

    if (!allowedTransitions || !allowedTransitions.includes(dto.lifecycleStage)) {
      throw new BadRequestException(
        `Invalid lifecycle transition from '${currentStage}' to '${dto.lifecycleStage}'.`,
      );
    }

    return this.prisma.cropCycle.update({
      where: { id: cycleId },
      data: {
        lifecycleStage: dto.lifecycleStage,
      },
    });
  }

  async validateLifecycleTransition(
    fromStage: string,
    toStage: string,
  ): Promise<boolean> {
    const allowed = VALID_STAGE_TRANSITIONS[fromStage];
    return Boolean(allowed && allowed.includes(toStage));
  }
}
