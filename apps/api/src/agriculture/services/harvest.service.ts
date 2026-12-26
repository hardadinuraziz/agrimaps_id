import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateHarvestDto {
  organizationId: string;
  farmId: string;
  fieldId: string;
  cropCycleId: string;
  harvestDate: string | Date;
  harvestQuantity: number;
  unit: string;
  qualityGrade: string;
  rejectedQuantity?: number;
  acceptedQuantity?: number;
  batchCode?: string;
  responsibleUserId: string;
  evidenceUrl?: string;
}

export interface UpdateHarvestDto {
  harvestDate?: string | Date;
  harvestQuantity?: number;
  unit?: string;
  qualityGrade?: string;
  rejectedQuantity?: number;
  acceptedQuantity?: number;
  batchCode?: string;
  evidenceUrl?: string;
}

export interface HarvestFilters {
  organizationId: string;
  farmId?: string;
  fieldId?: string;
  cropCycleId?: string;
  qualityGrade?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  page?: number;
  limit?: number;
}

@Injectable()
export class HarvestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreateHarvestDto, userId: string) {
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

    const cycle = await this.prisma.cropCycle.findUnique({
      where: { id: dto.cropCycleId },
    });
    if (!cycle || cycle.fieldId !== dto.fieldId) {
      throw new BadRequestException('Invalid crop cycle for this field.');
    }

    if (dto.batchCode) {
      const existing = await this.prisma.traceabilityBatch.findUnique({
        where: { batchCode: dto.batchCode },
      });
      if (existing) {
        throw new BadRequestException(
          `Batch code '${dto.batchCode}' already exists.`,
        );
      }
    }

    const responsibleUser = await this.prisma.user.findUnique({
      where: { id: dto.responsibleUserId },
    });
    if (!responsibleUser) {
      throw new NotFoundException('Responsible user not found.');
    }

    const acceptedQuantity =
      dto.acceptedQuantity ?? dto.harvestQuantity - (dto.rejectedQuantity ?? 0);

    return this.prisma.harvest.create({
      data: {
        organizationId: dto.organizationId,
        farmId: dto.farmId,
        fieldId: dto.fieldId,
        cropCycleId: dto.cropCycleId,
        harvestDate: new Date(dto.harvestDate),
        harvestQuantity: dto.harvestQuantity,
        unit: dto.unit,
        qualityGrade: dto.qualityGrade,
        rejectedQuantity: dto.rejectedQuantity ?? null,
        acceptedQuantity,
        batchCode: dto.batchCode ?? null,
        responsibleUserId: dto.responsibleUserId,
        evidenceUrl: dto.evidenceUrl ?? null,
      },
    });
  }

  async list(
    filters: HarvestFilters,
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
    if (filters.qualityGrade) where.qualityGrade = filters.qualityGrade;

    if (filters.startDate || filters.endDate) {
      where.harvestDate = {};
      if (filters.startDate) where.harvestDate.gte = new Date(filters.startDate);
      if (filters.endDate) where.harvestDate.lte = new Date(filters.endDate);
    }

    const [harvests, total] = await this.prisma.$transaction(async (tx) => {
      const [harvests, total] = await Promise.all([
        tx.harvest.findMany({
          where,
          orderBy: { harvestDate: 'desc' },
          skip,
          take: limit,
          include: {
            field: { select: { id: true, name: true, fieldCode: true } },
            cropCycle: { select: { id: true, name: true } },
          },
        }),
        tx.harvest.count({ where }),
      ]);
      return [harvests, total];
    });

    return {
      harvests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOne(harvestId: string, userId: string) {
    const harvest = await this.prisma.harvest.findUnique({
      where: { id: harvestId },
      include: {
        field: true,
        cropCycle: true,
      },
    });

    if (!harvest) {
      throw new NotFoundException('Harvest not found.');
    }

    await this.organizationAccess.requireMembership(
      harvest.organizationId,
      userId,
    );

    return harvest;
  }

  async update(
    harvestId: string,
    dto: UpdateHarvestDto,
    userId: string,
  ) {
    const harvest = await this.prisma.harvest.findUnique({
      where: { id: harvestId },
    });

    if (!harvest) {
      throw new NotFoundException('Harvest not found.');
    }

    await this.organizationAccess.requireMembership(
      harvest.organizationId,
      userId,
    );

    const acceptedQuantity =
      dto.acceptedQuantity ??
      (dto.harvestQuantity ?? harvest.harvestQuantity) -
        (dto.rejectedQuantity ?? harvest.rejectedQuantity ?? 0);

    return this.prisma.harvest.update({
      where: { id: harvestId },
      data: {
        harvestDate: dto.harvestDate ? new Date(dto.harvestDate) : undefined,
        harvestQuantity: dto.harvestQuantity,
        unit: dto.unit,
        qualityGrade: dto.qualityGrade,
        rejectedQuantity: dto.rejectedQuantity ?? undefined,
        acceptedQuantity,
        batchCode: dto.batchCode ?? undefined,
        evidenceUrl: dto.evidenceUrl ?? undefined,
      },
    });
  }

  async deleteHarvest(harvestId: string, userId: string) {
    const harvest = await this.prisma.harvest.findUnique({
      where: { id: harvestId },
    });

    if (!harvest) {
      throw new NotFoundException('Harvest not found.');
    }

    await this.organizationAccess.requireMembership(
      harvest.organizationId,
      userId,
    );

    return this.prisma.harvest.delete({
      where: { id: harvestId },
    });
  }
}
