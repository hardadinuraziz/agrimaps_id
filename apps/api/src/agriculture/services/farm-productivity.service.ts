import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface FarmProductivityMetrics {
  farmId: string;
  farmName: string;
  totalAreaHectares: number | null;
  fieldCount: number;
  activeCropCycles: number;
  completedCropCycles: number;
  totalHarvestKg: number | null;
  totalRevenueMinor: number | null;
  totalCostMinor: number | null;
  profitMinor: number | null;
  profitPerHectare: number | null;
  yieldPerHectare: number | null;
  activityCount: number;
  activitiesByCategory: Array<{ category: string; count: number }>;
  recentActivities: Array<{
    id: string;
    category: string;
    activityDate: Date;
    fieldName?: string;
    description?: string;
  }>;
}

export interface FieldProductivityMetrics {
  fieldId: string;
  fieldName: string;
  fieldCode: string | null;
  cropType: string | null;
  areaHectares: number | null;
  status: string;
  cropCycles: Array<{
    id: string;
    name: string;
    status: string;
    plantingDate: Date | null;
    expectedHarvest: Date | null;
    actualHarvest: Date | null;
    expectedYield: number | null;
    yieldKg: number | null;
    yieldPerHectare: number | null;
  }>;
  totalHarvestKg: number | null;
  avgYieldPerHectare: number | null;
  activityCount: number;
  lastActivityDate: Date | null;
  soilAnalysisCount: number;
  lastSoilAnalysisDate: Date | null;
}

export interface OrganizationProductivitySummary {
  organizationId: string;
  farmCount: number;
  fieldCount: number;
  totalAreaHectares: number | null;
  totalHarvestKg: number | null;
  totalRevenueMinor: number | null;
  totalCostMinor: number | null;
  profitMinor: number | null;
  farms: FarmProductivityMetrics[];
  generatedAt: Date;
}

@Injectable()
export class FarmProductivityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async getFarmProductivity(
    farmId: string,
    userId: string,
  ): Promise<FarmProductivityMetrics> {
    const farm = await this.prisma.farm.findUnique({
      where: { id: farmId },
      include: {
        fields: {
          include: {
            cropCycles: {
              include: {
                harvests: true,
              },
            },
            farmActivities: true,
          },
        },
        farmActivities: true,
        harvests: true,
      },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found.');
    }

    await this.organizationAccess.requireMembership(
      farm.organizationId,
      userId,
    );

    const allActivities = farm.farmActivities as any[];
    const allHarvests = farm.harvests as any[];

    const activeCycles = (farm.fields as any[]).reduce(
      (sum: number, f: any) =>
        sum +
        f.cropCycles.filter(
          (c: any) => c.status === 'GROWING' || c.status === 'PLANTING',
        ).length,
      0,
    );

    const completedCycles = (farm.fields as any[]).reduce(
      (sum: number, f: any) =>
        sum + f.cropCycles.filter((c: any) => c.status === 'COMPLETED').length,
      0,
    );

    const totalHarvestKg = allHarvests.reduce(
      (sum: number, h: any) => sum + Number(h.yieldKg ?? h.harvestQuantity ?? 0),
      0,
    );

    const totalRevenueMinor = allHarvests.reduce((sum: number, h: any) => {
      const acceptedQty = Number(h.acceptedQuantity ?? h.harvestQuantity ?? 0);
      return sum + acceptedQty;
    }, 0);

    const totalCostMinor = allActivities.reduce(
      (sum: number, a: any) => sum + Number(a.laborCost ?? 0),
      0,
    );

    const profitMinor = totalRevenueMinor - totalCostMinor;
    const totalArea = Number(farm.areaHectares ?? 0);
    const profitPerHectare = totalArea > 0 ? profitMinor / totalArea : null;
    const yieldPerHectare =
      totalArea > 0 ? totalHarvestKg / totalArea : null;

    const activitiesByCategory: Record<string, number> = {};
    for (const a of allActivities) {
      activitiesByCategory[a.category] = (activitiesByCategory[a.category] ?? 0) + 1;
    }

    const recentActivities = [...allActivities]
      .sort((a: any, b: any) => b.activityDate.getTime() - a.activityDate.getTime())
      .slice(0, 10)
      .map((a: any) => {
        const field = (farm.fields as any[]).find((f: any) => f.id === a.fieldId);
        return {
          id: a.id,
          category: a.category,
          activityDate: a.activityDate,
          fieldName: field?.name,
          description: a.description,
        };
      });

    return {
      farmId,
      farmName: farm.name,
      totalAreaHectares: totalArea > 0 ? totalArea : null,
      fieldCount: (farm.fields as any[]).length,
      activeCropCycles: activeCycles,
      completedCropCycles: completedCycles,
      totalHarvestKg: totalHarvestKg > 0 ? totalHarvestKg : null,
      totalRevenueMinor: totalRevenueMinor > 0 ? totalRevenueMinor : null,
      totalCostMinor: totalCostMinor > 0 ? totalCostMinor : null,
      profitMinor: profitMinor !== 0 ? profitMinor : null,
      profitPerHectare,
      yieldPerHectare,
      activityCount: allActivities.length,
      activitiesByCategory: Object.entries(activitiesByCategory).map(
        ([category, count]) => ({ category, count }),
      ),
      recentActivities,
    };
  }

  async getFieldProductivity(
    fieldId: string,
    userId: string,
  ): Promise<FieldProductivityMetrics> {
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: {
        farm: true,
        cropCycles: {
          include: { harvests: true },
          orderBy: { createdAt: 'desc' },
        },
        farmActivities: {
          orderBy: { activityDate: 'desc' },
        },
        soilAnalyses: {
          orderBy: { sampleDate: 'desc' },
        },
      },
    });

    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.organizationAccess.requireMembership(
      field.farm.organizationId,
      userId,
    );

    const allHarvests = (field.cropCycles as any[]).flatMap((c: any) => c.harvests);
    const totalHarvestKg = allHarvests.reduce(
      (sum: number, h: any) => sum + Number(h.yieldKg ?? h.harvestQuantity ?? 0),
      0,
    );

    const totalArea = Number(field.areaHectares ?? 0);
    const avgYieldPerHectare =
      totalArea > 0 && totalHarvestKg > 0 ? totalHarvestKg / totalArea : null;

    const lastActivity = field.farmActivities[0] as any;
    const lastSoilAnalysis = field.soilAnalyses[0] as any;

    return {
      fieldId,
      fieldName: field.name,
      fieldCode: field.fieldCode,
      cropType: field.cropType,
      areaHectares: totalArea > 0 ? totalArea : null,
      status: field.status,
      cropCycles: (field.cropCycles as any[]).map((c: any) => {
        const cycleHarvests = c.harvests;
        const cycleYieldKg = cycleHarvests.reduce(
          (sum: number, h: any) => sum + Number(h.yieldKg ?? h.harvestQuantity ?? 0),
          0,
        );
        const cycleArea = Number(c.areaHectares ?? field.areaHectares ?? 0);
        return {
          id: c.id,
          name: c.name,
          status: c.status,
          plantingDate: c.plantingDate,
          expectedHarvest: c.expectedHarvest,
          actualHarvest: c.actualHarvest,
          expectedYield: Number(c.expectedYield ?? 0) || null,
          yieldKg: cycleYieldKg > 0 ? cycleYieldKg : null,
          yieldPerHectare:
            cycleArea > 0 && cycleYieldKg > 0 ? cycleYieldKg / cycleArea : null,
        };
      }),
      totalHarvestKg: totalHarvestKg > 0 ? totalHarvestKg : null,
      avgYieldPerHectare,
      activityCount: field.farmActivities.length,
      lastActivityDate: lastActivity?.activityDate ?? null,
      soilAnalysisCount: field.soilAnalyses.length,
      lastSoilAnalysisDate: lastSoilAnalysis?.sampleDate ?? null,
    };
  }

  async getOrganizationProductivity(
    organizationId: string,
    userId: string,
  ): Promise<OrganizationProductivitySummary> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const farms = await this.prisma.farm.findMany({
      where: { organizationId },
      include: {
        fields: {
          include: {
            cropCycles: {
              include: { harvests: true },
            },
          },
        },
        farmActivities: true,
        harvests: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    let totalArea = 0;
    let totalHarvestKg = 0;
    let totalRevenueMinor = 0;
    let totalCostMinor = 0;
    const farmMetrics: FarmProductivityMetrics[] = [];

    for (const farm of farms as any[]) {
      const allActivities = farm.farmActivities as any[];
      const allHarvests = farm.harvests as any[];

      const farmHarvestKg = allHarvests.reduce(
        (sum: number, h: any) => sum + Number(h.yieldKg ?? h.harvestQuantity ?? 0),
        0,
      );
      const farmRevenue = allHarvests.reduce((sum: number, h: any) => {
        const acceptedQty = Number(
          h.acceptedQuantity ?? h.harvestQuantity ?? 0,
        );
        return sum + acceptedQty;
      }, 0);
      const farmCost = allActivities.reduce(
        (sum: number, a: any) => sum + Number(a.laborCost ?? 0),
        0,
      );

      totalArea += Number(farm.areaHectares ?? 0);
      totalHarvestKg += farmHarvestKg;
      totalRevenueMinor += farmRevenue;
      totalCostMinor += farmCost;

      farmMetrics.push({
        farmId: farm.id,
        farmName: farm.name,
        totalAreaHectares:
          Number(farm.areaHectares ?? 0) > 0
            ? Number(farm.areaHectares)
            : null,
        fieldCount: (farm.fields as any[]).length,
        activeCropCycles: (farm.fields as any[]).reduce(
          (sum: number, f: any) =>
            sum +
            f.cropCycles.filter(
              (c: any) => c.status === 'GROWING' || c.status === 'PLANTING',
            ).length,
          0,
        ),
        completedCropCycles: (farm.fields as any[]).reduce(
          (sum: number, f: any) =>
            sum + f.cropCycles.filter((c: any) => c.status === 'COMPLETED').length,
          0,
        ),
        totalHarvestKg: farmHarvestKg > 0 ? farmHarvestKg : null,
        totalRevenueMinor: farmRevenue > 0 ? farmRevenue : null,
        totalCostMinor: farmCost > 0 ? farmCost : null,
        profitMinor: farmRevenue - farmCost !== 0 ? farmRevenue - farmCost : null,
        profitPerHectare: null,
        yieldPerHectare: null,
        activityCount: allActivities.length,
        activitiesByCategory: [],
        recentActivities: [],
      });
    }

    const totalAreaVal = totalArea > 0 ? totalArea : null;
    const totalProfitMinor = totalRevenueMinor - totalCostMinor;

    return {
      organizationId,
      farmCount: farms.length,
      fieldCount: (farms as any[]).reduce((sum: number, f: any) => sum + (f.fields as any[]).length, 0),
      totalAreaHectares: totalAreaVal,
      totalHarvestKg: totalHarvestKg > 0 ? totalHarvestKg : null,
      totalRevenueMinor: totalRevenueMinor > 0 ? totalRevenueMinor : null,
      totalCostMinor: totalCostMinor > 0 ? totalCostMinor : null,
      profitMinor: totalProfitMinor !== 0 ? totalProfitMinor : null,
      farms: farmMetrics,
      generatedAt: new Date(),
    };
  }
}
