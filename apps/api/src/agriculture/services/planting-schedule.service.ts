import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface PlantingScheduleEntry {
  id: string;
  fieldId: string;
  fieldName: string;
  farmId: string;
  farmName: string;
  cropVarietyId?: string;
  cropVarietyName?: string;
  plannedPlantingDate: Date;
  plannedHarvestDate?: Date;
  actualPlantingDate?: Date;
  actualHarvestDate?: Date;
  areaHectares: number | null;
  status: 'PLANNED' | 'PLANTING' | 'GROWING' | 'HARVESTING' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
}

export interface PlantingScheduleFilters {
  organizationId: string;
  farmId?: string;
  fieldId?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}

export interface PlantingCalendarView {
  organizationId: string;
  viewStart: Date;
  viewEnd: Date;
  entries: PlantingScheduleEntry[];
  summary: {
    total: number;
    planned: number;
    planting: number;
    growing: number;
    harvesting: number;
    completed: number;
    cancelled: number;
  };
}

export interface CreatePlantingScheduleDto {
  organizationId: string;
  farmId: string;
  fieldId: string;
  cropVarietyId?: string;
  plannedPlantingDate: string;
  plannedHarvestDate?: string;
  areaHectares?: number;
  notes?: string;
}

export interface UpdatePlantingScheduleDto {
  cropVarietyId?: string;
  plannedPlantingDate?: string;
  plannedHarvestDate?: string;
  actualPlantingDate?: string;
  actualHarvestDate?: string;
  areaHectares?: number;
  status?: string;
  notes?: string;
}

@Injectable()
export class PlantingScheduleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async createSchedule(
    dto: CreatePlantingScheduleDto,
    userId: string,
  ): Promise<PlantingScheduleEntry> {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    const farm = await this.prisma.farm.findUnique({
      where: { id: dto.farmId },
    });
    if (!farm || farm.organizationId !== dto.organizationId) {
      throw new NotFoundException('Farm not found for this organization.');
    }

    const field = await this.prisma.field.findUnique({
      where: { id: dto.fieldId },
    });
    if (!field || field.farmId !== dto.farmId) {
      throw new NotFoundException('Field not found for this farm.');
    }

    let cropVarietyName: string | undefined;
    if (dto.cropVarietyId) {
      const variety = await this.prisma.cropVariety.findUnique({
        where: { id: dto.cropVarietyId },
      });
      if (!variety) {
        throw new NotFoundException('Crop variety not found.');
      }
      cropVarietyName = variety.name;
    }

    const plantingDate = new Date(dto.plannedPlantingDate);
    let harvestDate: Date | undefined;
    if (dto.plannedHarvestDate) {
      harvestDate = new Date(dto.plannedHarvestDate);
    } else if (dto.cropVarietyId) {
      const variety = await this.prisma.cropVariety.findUnique({
        where: { id: dto.cropVarietyId },
      });
      if (variety?.maturityDays) {
        harvestDate = new Date(
          plantingDate.getTime() + variety.maturityDays * 24 * 60 * 60 * 1000,
        );
      }
    }

    const cycle = await this.prisma.cropCycle.create({
      data: {
        organizationId: dto.organizationId,
        farmId: dto.farmId,
        fieldId: dto.fieldId,
        cropVarietyId: dto.cropVarietyId ?? null,
        name: `${cropVarietyName ?? 'Crop'} - ${plantingDate.toISOString().slice(0, 10)}`,
        plantingDate,
        expectedHarvest: harvestDate ?? null,
        status: 'PLANNED',
        lifecycleStage: 'LAND_PREPARATION',
        areaHectares: dto.areaHectares ?? null,
        notes: dto.notes ?? null,
      },
      include: {
        field: { select: { id: true, name: true } },
        farm: { select: { id: true, name: true } },
        cropVariety: { select: { id: true, name: true } },
      },
    });

    return this.mapToEntry(cycle);
  }

  async getSchedules(
    filters: PlantingScheduleFilters,
    userId: string,
  ): Promise<PlantingScheduleEntry[]> {
    await this.organizationAccess.requireMembership(
      filters.organizationId,
      userId,
    );

    const cycles = await this.prisma.cropCycle.findMany({
      where: {
        organizationId: filters.organizationId,
        ...(filters.farmId ? { farmId: filters.farmId } : {}),
        ...(filters.fieldId ? { fieldId: filters.fieldId } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.startDate || filters.endDate
          ? {
              plantingDate: {
                ...(filters.startDate ? { gte: new Date(filters.startDate) } : {}),
                ...(filters.endDate ? { lte: new Date(filters.endDate) } : {}),
              },
            }
          : {}),
      },
      include: {
        field: { select: { id: true, name: true, farmId: true } },
        farm: { select: { id: true, name: true } },
        cropVariety: { select: { id: true, name: true } },
      },
      orderBy: { plantingDate: 'asc' },
    });

    return (cycles as any[]).map((c: any) => this.mapToEntry(c));
  }

  async getCalendarView(
    organizationId: string,
    userId: string,
    startDate?: string,
    endDate?: string,
  ): Promise<PlantingCalendarView> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const viewStart = startDate ? new Date(startDate) : new Date();
    const viewEnd = endDate ? new Date(endDate) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    const entries = await this.getSchedules(
      {
        organizationId,
        startDate: viewStart.toISOString(),
        endDate: viewEnd.toISOString(),
      },
      userId,
    );

    const summary = entries.reduce(
      (acc, e) => {
        acc.total++;
        acc[e.status.toLowerCase() as keyof typeof acc] = (
          acc[e.status.toLowerCase() as keyof typeof acc] ?? 0
        ) + 1;
        return acc;
      },
      {
        total: 0,
        planned: 0,
        planting: 0,
        growing: 0,
        harvesting: 0,
        completed: 0,
        cancelled: 0,
      },
    );

    return {
      organizationId,
      viewStart,
      viewEnd,
      entries,
      summary,
    };
  }

  async updateSchedule(
    scheduleId: string,
    dto: UpdatePlantingScheduleDto,
    userId: string,
  ): Promise<PlantingScheduleEntry> {
    const cycle = await this.prisma.cropCycle.findUnique({
      where: { id: scheduleId },
    });

    if (!cycle) {
      throw new NotFoundException('Planting schedule not found.');
    }

    await this.organizationAccess.requireMembership(
      cycle.organizationId,
      userId,
    );

    const updateData: any = {};
    if (dto.cropVarietyId !== undefined) updateData.cropVarietyId = dto.cropVarietyId;
    if (dto.plannedPlantingDate !== undefined)
      updateData.plantingDate = new Date(dto.plannedPlantingDate);
    if (dto.plannedHarvestDate !== undefined)
      updateData.expectedHarvest = new Date(dto.plannedHarvestDate);
    if (dto.actualPlantingDate !== undefined)
      updateData.plantingDate = new Date(dto.actualPlantingDate);
    if (dto.actualHarvestDate !== undefined)
      updateData.actualHarvest = new Date(dto.actualHarvestDate);
    if (dto.areaHectares !== undefined) updateData.areaHectares = dto.areaHectares;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.notes !== undefined) updateData.notes = dto.notes;

    const updated = await this.prisma.cropCycle.update({
      where: { id: scheduleId },
      data: updateData,
      include: {
        field: { select: { id: true, name: true, farmId: true } },
        farm: { select: { id: true, name: true } },
        cropVariety: { select: { id: true, name: true } },
      },
    });

    return this.mapToEntry(updated);
  }

  async deleteSchedule(
    scheduleId: string,
    userId: string,
  ): Promise<{ deleted: boolean }> {
    const cycle = await this.prisma.cropCycle.findUnique({
      where: { id: scheduleId },
    });

    if (!cycle) {
      throw new NotFoundException('Planting schedule not found.');
    }

    await this.organizationAccess.requireMembership(
      cycle.organizationId,
      userId,
    );

    await this.prisma.cropCycle.delete({ where: { id: scheduleId } });

    return { deleted: true };
  }

  async getUpcomingPlantings(
    organizationId: string,
    userId: string,
    days: number = 30,
  ): Promise<PlantingScheduleEntry[]> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const now = new Date();
    const futureDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const cycles = await this.prisma.cropCycle.findMany({
      where: {
        organizationId,
        status: 'PLANNED',
        plantingDate: { gte: now, lte: futureDate },
      },
      include: {
        field: { select: { id: true, name: true, farmId: true } },
        farm: { select: { id: true, name: true } },
        cropVariety: { select: { id: true, name: true } },
      },
      orderBy: { plantingDate: 'asc' },
    });

    return (cycles as any[]).map((c: any) => this.mapToEntry(c));
  }

  private mapToEntry(cycle: any): PlantingScheduleEntry {
    return {
      id: cycle.id,
      fieldId: cycle.fieldId,
      fieldName: cycle.field?.name ?? '',
      farmId: cycle.farmId,
      farmName: cycle.farm?.name ?? '',
      cropVarietyId: cycle.cropVarietyId ?? undefined,
      cropVarietyName: cycle.cropVariety?.name ?? undefined,
      plannedPlantingDate: cycle.plantingDate,
      plannedHarvestDate: cycle.expectedHarvest ?? undefined,
      actualPlantingDate: cycle.plantingDate,
      actualHarvestDate: cycle.actualHarvest ?? undefined,
      areaHectares: cycle.areaHectares ? Number(cycle.areaHectares) : null,
      status: cycle.status,
      notes: cycle.notes ?? undefined,
    };
  }
}
