import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface ReportConfig {
  organizationId: string;
  type: 'yield_analysis' | 'cost_analysis' | 'farm_performance' | 'satellite_summary' | 'harvest_summary';
  parameters?: {
    fieldId?: string;
    farmId?: string;
    startDate?: string;
    endDate?: string;
    cropCycleId?: string;
  };
}

export interface ReportResult {
  reportId: string;
  type: string;
  generatedAt: string;
  data: any;
  summary: any;
}

@Injectable()
export class ReportingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async generateReport(config: ReportConfig, userId: string) {
    await this.organizationAccess.requireMembership(
      config.organizationId,
      userId,
    );

    switch (config.type) {
      case 'yield_analysis':
        return this.generateYieldAnalysis(config, userId);
      case 'cost_analysis':
        return this.generateCostAnalysis(config, userId);
      case 'farm_performance':
        return this.generateFarmPerformance(config, userId);
      case 'satellite_summary':
        return this.generateSatelliteSummary(config, userId);
      case 'harvest_summary':
        return this.generateHarvestSummary(config, userId);
      default:
        throw new BadRequestException(`Invalid report type: ${config.type}`);
    }
  }

  private async generateYieldAnalysis(config: ReportConfig, userId: string): Promise<ReportResult> {
    const where: any = { organizationId: config.organizationId };

    if (config.parameters?.fieldId) {
      where.fieldId = config.parameters.fieldId;
    }

    if (config.parameters?.farmId) {
      where.farmId = config.parameters.farmId;
    }

    if (config.parameters?.cropCycleId) {
      where.cropCycleId = config.parameters.cropCycleId;
    }

    if (config.parameters?.startDate || config.parameters?.endDate) {
      where.createdAt = {};
      if (config.parameters.startDate) {
        where.createdAt.gte = new Date(config.parameters.startDate);
      }
      if (config.parameters.endDate) {
        where.createdAt.lte = new Date(config.parameters.endDate);
      }
    }

    const [harvests, fields, cropCycles] = await this.prisma.$transaction(async (tx) => {
      const [harvests, fields, cropCycles] = await Promise.all([
        tx.harvest.findMany({
          where,
          include: {
            field: { select: { id: true, name: true, areaHectares: true } },
            cropCycle: { select: { id: true, name: true, cropVariety: true } },
          },
        }),
        tx.field.findMany({
          where: { farm: { organizationId: config.organizationId } },
          select: { id: true, name: true, areaHectares: true },
        }),
        tx.cropCycle.findMany({
          where: { organizationId: config.organizationId },
          include: { cropVariety: true },
        }),
      ]);
      return [harvests, fields, cropCycles];
    });

    const totalYield = harvests.reduce(
      (sum: number, h: any) => sum + Number(h.harvestQuantity ?? 0),
      0,
    );

    const totalArea = fields.reduce(
      (sum: number, f: any) => sum + Number(f.areaHectares ?? 0),
      0,
    );

    const avgYieldPerHa = totalArea > 0 ? totalYield / totalArea : 0;

    return {
      reportId: `yield_${Date.now()}`,
      type: 'yield_analysis',
      generatedAt: new Date().toISOString(),
      data: {
        harvests,
        fields,
        cropCycles,
        totalYield,
        totalArea,
        avgYieldPerHa,
      },
      summary: {
        totalHarvests: harvests.length,
        totalFields: fields.length,
        totalCropCycles: cropCycles.length,
        avgYieldPerHa: Math.round(avgYieldPerHa * 100) / 100,
      },
    };
  }

  private async generateCostAnalysis(config: ReportConfig, userId: string): Promise<ReportResult> {
    const where: any = { organizationId: config.organizationId };

    if (config.parameters?.startDate || config.parameters?.endDate) {
      where.createdAt = {};
      if (config.parameters.startDate) {
        where.createdAt.gte = new Date(config.parameters.startDate);
      }
      if (config.parameters.endDate) {
        where.createdAt.lte = new Date(config.parameters.endDate);
      }
    }

    const [activities, inventoryMovements, workOrders] = await this.prisma.$transaction(async (tx) => {
      const [activities, inventoryMovements, workOrders] = await Promise.all([
        tx.farmActivity.findMany({
          where,
          include: {
            field: { select: { id: true, name: true } },
          },
        }),
        tx.inventoryMovement.findMany({
          where: {
            inventoryItem: { organizationId: config.organizationId },
          },
        }),
        tx.workOrder.findMany({
          where: {
            field: { farm: { organizationId: config.organizationId } },
          },
        }),
      ]);
      return [activities, inventoryMovements, workOrders];
    });

    const totalLaborCost = activities.reduce(
      (sum: number, a: any) => sum + Number(a.laborCost ?? 0),
      0,
    );

    const totalMaterialCost = inventoryMovements.reduce(
      (sum: number, m: any) => sum + Number(m.totalCost ?? 0),
      0,
    );

    return {
      reportId: `cost_${Date.now()}`,
      type: 'cost_analysis',
      generatedAt: new Date().toISOString(),
      data: {
        activities,
        inventoryMovements,
        workOrders,
        totalLaborCost,
        totalMaterialCost,
        totalCost: totalLaborCost + totalMaterialCost,
      },
      summary: {
        totalActivities: activities.length,
        totalInventoryMovements: inventoryMovements.length,
        totalWorkOrders: workOrders.length,
        totalLaborCost: Math.round(totalLaborCost * 100) / 100,
        totalMaterialCost: Math.round(totalMaterialCost * 100) / 100,
        totalCost: Math.round((totalLaborCost + totalMaterialCost) * 100) / 100,
      },
    };
  }

  private async generateFarmPerformance(config: ReportConfig, userId: string): Promise<ReportResult> {
    const farms = await this.prisma.farm.findMany({
      where: { organizationId: config.organizationId },
      include: {
        fields: {
          include: {
            cropCycles: true,
            harvests: true,
            farmActivities: true,
          },
        },
      },
    });

    const farmPerformance = farms.map((farm: any) => {
      const totalFields = farm.fields.length;
      const totalArea = farm.fields.reduce(
        (sum: number, f: any) => sum + Number(f.areaHectares ?? 0),
        0,
      );
      const totalHarvests = farm.fields.reduce(
        (sum: number, f: any) => sum + f.harvests.length,
        0,
      );
      const totalActivities = farm.fields.reduce(
        (sum: number, f: any) => sum + f.farmActivities.length,
        0,
      );
      const totalCropCycles = farm.fields.reduce(
        (sum: number, f: any) => sum + f.cropCycles.length,
        0,
      );

      return {
        farmId: farm.id,
        farmName: farm.name,
        totalFields,
        totalArea,
        totalHarvests,
        totalActivities,
        totalCropCycles,
        avgYieldPerHa:
          totalArea > 0
            ? totalHarvests / totalArea
            : 0,
      };
    });

    return {
      reportId: `farm_perf_${Date.now()}`,
      type: 'farm_performance',
      generatedAt: new Date().toISOString(),
      data: {
        farms: farmPerformance,
      },
      summary: {
        totalFarms: farms.length,
        totalFields: farmPerformance.reduce(
          (sum: number, f: any) => sum + f.totalFields,
          0,
        ),
        totalArea: farmPerformance.reduce(
          (sum: number, f: any) => sum + Number(f.totalArea),
          0,
        ),
      },
    };
  }

  private async generateSatelliteSummary(config: ReportConfig, userId: string): Promise<ReportResult> {
    const observations = await this.prisma.satelliteImagery.findMany({
      where: {
        field: { farm: { organizationId: config.organizationId } },
      },
      include: {
        field: { select: { id: true, name: true } },
      },
    });

    const ndviValues = observations
      .filter((o: any) => o.ndvi !== null && o.ndvi !== undefined)
      .map((o: any) => Number(o.ndvi));

    const avgNDVI =
      ndviValues.length > 0
        ? ndviValues.reduce((a: number, b: number) => a + b, 0) /
          ndviValues.length
        : 0;

    return {
      reportId: `satellite_${Date.now()}`,
      type: 'satellite_summary',
      generatedAt: new Date().toISOString(),
      data: {
        observations,
        avgNDVI,
        totalObservations: observations.length,
      },
      summary: {
        totalObservations: observations.length,
        avgNDVI: Math.round(avgNDVI * 10000) / 10000,
        fieldsWithData: observations.filter((o: any) => o.ndvi !== null).length,
      },
    };
  }

  private async generateHarvestSummary(config: ReportConfig, userId: string): Promise<ReportResult> {
    const harvests = await this.prisma.harvest.findMany({
      where: {
        field: { farm: { organizationId: config.organizationId } },
      },
      include: {
        field: { select: { id: true, name: true } },
        cropCycle: { select: { id: true, name: true } },
      },
    });

    const totalQuantity = harvests.reduce(
      (sum: number, h: any) => sum + Number(h.harvestQuantity ?? 0),
      0,
    );

    const byCrop = harvests.reduce(
      (acc: Record<string, number>, h: any) => {
        const cropName = h.cropCycle?.name ?? 'Unknown';
        acc[cropName] = (acc[cropName] ?? 0) + Number(h.harvestQuantity ?? 0);
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      reportId: `harvest_${Date.now()}`,
      type: 'harvest_summary',
      generatedAt: new Date().toISOString(),
      data: {
        harvests,
        totalQuantity,
        byCrop,
      },
      summary: {
        totalHarvests: harvests.length,
        totalQuantity: Math.round(totalQuantity * 100) / 100,
        crops: Object.keys(byCrop).length,
      },
    };
  }

  async listReports(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    return {
      reportTypes: [
        'yield_analysis',
        'cost_analysis',
        'farm_performance',
        'satellite_summary',
        'harvest_summary',
      ],
      message: 'Available report types for generation.',
    };
  }
}