import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface FarmOverviewDto {
  farmId: string;
  name: string;
  description?: string;
  address?: string;
  location?: string;
  areaHectares?: number;
  status: string;
  organizationId: string;
  organizationName?: string;
  totalFields: number;
  activeFields: number;
  totalAreaHectares?: number;
  activeCropCycles: number;
  completedCropCycles: number;
  totalActivities: number;
  totalHarvests: number;
  totalHarvestQuantity?: number;
  latestSatelliteObservation?: {
    captureDate: Date;
    ndvi?: number;
    source: string;
  };
  fields: Array<{
    id: string;
    name: string;
    fieldCode?: string;
    areaHectares?: number;
    perimeterMeters?: number;
    status: string;
    cropType?: string;
    currentCycle?: {
      id: string;
      name: string;
      status: string;
      lifecycleStage?: string;
      plantingDate?: Date;
      expectedHarvest?: Date;
    };
    latestActivity?: {
      id: string;
      category: string;
      activityDate: Date;
      description?: string;
    };
    latestHarvest?: {
      id: string;
      harvestDate: Date;
      harvestQuantity: number;
      unit: string;
      qualityGrade: string;
    };
    latestSatellite?: {
      captureDate: Date;
      ndvi?: number;
      source: string;
    };
  }>;
}

export interface FieldOverviewDto {
  fieldId: string;
  name: string;
  fieldCode?: string;
  farmId: string;
  farmName: string;
  cropType?: string;
  plantingDate?: Date;
  harvestDate?: Date;
  status: string;
  areaHectares?: number;
  perimeterMeters?: number;
  boundaryGeoJson?: string;
  currentCycle?: {
    id: string;
    name: string;
    cropVariety?: { id: string; name: string; scientificName?: string };
    status: string;
    lifecycleStage?: string;
    plantingDate?: Date;
    expectedHarvest?: Date;
    actualHarvest?: Date;
    areaHectares?: number;
    expectedYield?: number;
    yieldKg?: number;
    responsibleUserId?: string;
  };
  soilAnalysis?: {
    id: string;
    sampleDate: Date;
    soilType?: string;
    phLevel?: number;
    nitrogen?: number;
    phosphorus?: number;
    potassium?: number;
    organicMatter?: number;
    moistureContent?: number;
    status: string;
  };
  activities: Array<{
    id: string;
    category: string;
    activityDate: Date;
    responsibleUserId: string;
    description?: string;
    quantity?: number;
    unit?: string;
    laborHours?: number;
    laborCost?: number;
  }>;
  harvests: Array<{
    id: string;
    harvestDate: Date;
    harvestQuantity: number;
    unit: string;
    qualityGrade: string;
    rejectedQuantity?: number;
    acceptedQuantity?: number;
    responsibleUserId: string;
  }>;
  satelliteObservations: Array<{
    id: string;
    source: string;
    observationType: string;
    captureDate: Date;
    cloudCover?: number;
    ndvi?: number;
    evi?: number;
    imageUrl?: string;
    status: string;
  }>;
}

@Injectable()
export class FarmDigitalTwinService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async getFarmOverview(
    farmId: string,
    userId: string,
  ): Promise<FarmOverviewDto> {
    const farm = await this.prisma.farm.findUnique({
      where: { id: farmId },
      include: {
        organization: true,
        fields: {
          include: {
            cropCycles: {
              where: {
                status: {
                  not: 'COMPLETED',
                },
              },
              orderBy: { updatedAt: 'desc' },
              take: 1,
            },
            farmActivities: {
              orderBy: { activityDate: 'desc' },
              take: 1,
            },
            harvests: {
              orderBy: { harvestDate: 'desc' },
              take: 1,
            },
            satelliteImagery: {
              orderBy: { captureDate: 'desc' },
              take: 1,
            },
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

    const activeCycles = farm.fields.reduce(
      (sum: number, f: any) => sum + f.cropCycles.length,
      0,
    );
    const totalActivities = farm.farmActivities.length;
    const totalHarvests = farm.harvests.length;
    const totalHarvestQuantity = farm.harvests.reduce(
      (sum: number, h: any) => sum + Number(h.harvestQuantity),
      0,
    );

    const latestSatellite = farm.fields
      .map((f: any) => f.latestSatellite)
      .filter(Boolean)
      .sort(
        (a: any, b: any) =>
          new Date(b!.captureDate).getTime() -
          new Date(a!.captureDate).getTime(),
      )[0];

    return {
      farmId: farm.id,
      name: farm.name,
      description: farm.description ?? undefined,
      address: farm.address ?? undefined,
      location: farm.location ?? undefined,
      areaHectares: farm.areaHectares
        ? Number(farm.areaHectares)
        : undefined,
      status: farm.status,
      organizationId: farm.organizationId,
      organizationName: farm.organization.name,
      totalFields: farm.fields.length,
      activeFields: farm.fields.filter((f: any) => f.status === 'ACTIVE').length,
      totalAreaHectares: farm.fields.reduce(
        (sum: number, f: any) => sum + (Number(f.areaHectares) || 0),
        0,
      ),
      activeCropCycles: activeCycles,
      completedCropCycles: farm.fields.reduce(
        (sum: number, f: any) =>
          sum +
          f.cropCycles.filter((c: any) => c.status === 'COMPLETED').length,
        0,
      ),
      totalActivities,
      totalHarvests,
      totalHarvestQuantity,
      latestSatelliteObservation: latestSatellite
        ? {
            captureDate: latestSatellite.captureDate,
            ndvi: latestSatellite.ndvi
              ? Number(latestSatellite.ndvi)
              : undefined,
            source: latestSatellite.source,
          }
        : undefined,
      fields: farm.fields.map((f: any) => {
        const current = f.cropCycles[0];
        const latestActivity = f.farmActivities[0];
        const latestHarvest = f.harvests[0];
        const latestSat = f.satelliteImagery[0];
        return {
          id: f.id,
          name: f.name,
          fieldCode: f.fieldCode ?? undefined,
          areaHectares: f.areaHectares
            ? Number(f.areaHectares)
            : undefined,
          perimeterMeters: f.perimeterMeters
            ? Number(f.perimeterMeters)
            : undefined,
          status: f.status,
          cropType: f.cropType ?? undefined,
          currentCycle: current
            ? {
                id: current.id,
                name: current.name,
                status: current.status,
                lifecycleStage: current.lifecycleStage ?? undefined,
                plantingDate: current.plantingDate ?? undefined,
                expectedHarvest: current.expectedHarvest ?? undefined,
              }
            : undefined,
          latestActivity: latestActivity
            ? {
                id: latestActivity.id,
                category: latestActivity.category,
                activityDate: latestActivity.activityDate,
                description: latestActivity.description ?? undefined,
              }
            : undefined,
          latestHarvest: latestHarvest
            ? {
                id: latestHarvest.id,
                harvestDate: latestHarvest.harvestDate,
                harvestQuantity: Number(latestHarvest.harvestQuantity),
                unit: latestHarvest.unit,
                qualityGrade: latestHarvest.qualityGrade,
              }
            : undefined,
          latestSatellite: latestSat
            ? {
                captureDate: latestSat.captureDate,
                ndvi: latestSat.ndvi
                  ? Number(latestSat.ndvi)
                  : undefined,
                source: latestSat.source,
              }
            : undefined,
        };
      }),
    };
  }

  async getFieldOverview(
    fieldId: string,
    userId: string,
  ): Promise<FieldOverviewDto> {
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: {
        farm: {
          include: { organization: true },
        },
        cropCycles: {
          orderBy: { updatedAt: 'desc' },
          take: 1,
          include: {
            cropVariety: true,
          },
        },
        soilAnalyses: {
          orderBy: { sampleDate: 'desc' },
          take: 1,
        },
        farmActivities: {
          orderBy: { activityDate: 'desc' },
          take: 20,
        },
        harvests: {
          orderBy: { harvestDate: 'desc' },
          take: 20,
        },
        satelliteImagery: {
          orderBy: { captureDate: 'desc' },
          take: 20,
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

    const currentCycle = field.cropCycles[0];
    const soilAnalysis = field.soilAnalyses[0];

    return {
      fieldId: field.id,
      name: field.name,
      fieldCode: field.fieldCode ?? undefined,
      farmId: field.farmId,
      farmName: field.farm.name,
      cropType: field.cropType ?? undefined,
      plantingDate: field.plantingDate ?? undefined,
      harvestDate: field.harvestDate ?? undefined,
      status: field.status,
      areaHectares: field.areaHectares
        ? Number(field.areaHectares)
        : undefined,
      perimeterMeters: field.perimeterMeters
        ? Number(field.perimeterMeters)
        : undefined,
      boundaryGeoJson: field.boundaryGeoJson ?? undefined,
      currentCycle: currentCycle
        ? {
            id: currentCycle.id,
            name: currentCycle.name,
            cropVariety: currentCycle.cropVariety
              ? {
                  id: currentCycle.cropVariety.id,
                  name: currentCycle.cropVariety.name,
                  scientificName:
                    currentCycle.cropVariety.scientificName ?? undefined,
                }
              : undefined,
            status: currentCycle.status,
            lifecycleStage: currentCycle.lifecycleStage ?? undefined,
            plantingDate: currentCycle.plantingDate ?? undefined,
            expectedHarvest: currentCycle.expectedHarvest ?? undefined,
            actualHarvest: currentCycle.actualHarvest ?? undefined,
            areaHectares: currentCycle.areaHectares
              ? Number(currentCycle.areaHectares)
              : undefined,
            expectedYield: currentCycle.expectedYield
              ? Number(currentCycle.expectedYield)
              : undefined,
            yieldKg: currentCycle.yieldKg
              ? Number(currentCycle.yieldKg)
              : undefined,
            responsibleUserId: currentCycle.responsibleUserId ?? undefined,
          }
        : undefined,
      soilAnalysis: soilAnalysis
        ? {
            id: soilAnalysis.id,
            sampleDate: soilAnalysis.sampleDate,
            soilType: soilAnalysis.soilType ?? undefined,
            phLevel: soilAnalysis.phLevel
              ? Number(soilAnalysis.phLevel)
              : undefined,
            nitrogen: soilAnalysis.nitrogen
              ? Number(soilAnalysis.nitrogen)
              : undefined,
            phosphorus: soilAnalysis.phosphorus
              ? Number(soilAnalysis.phosphorus)
              : undefined,
            potassium: soilAnalysis.potassium
              ? Number(soilAnalysis.potassium)
              : undefined,
            organicMatter: soilAnalysis.organicMatter
              ? Number(soilAnalysis.organicMatter)
              : undefined,
            moistureContent: soilAnalysis.moistureContent
              ? Number(soilAnalysis.moistureContent)
              : undefined,
            status: soilAnalysis.status,
          }
        : undefined,
      activities: field.farmActivities.map((a: any) => ({
        id: a.id,
        category: a.category,
        activityDate: a.activityDate,
        responsibleUserId: a.responsibleUserId,
        description: a.description ?? undefined,
        quantity: a.quantity ? Number(a.quantity) : undefined,
        unit: a.unit ?? undefined,
        laborHours: a.laborHours ? Number(a.laborHours) : undefined,
        laborCost: a.laborCost ? Number(a.laborCost) : undefined,
      })),
      harvests: field.harvests.map((h: any) => ({
        id: h.id,
        harvestDate: h.harvestDate,
        harvestQuantity: Number(h.harvestQuantity),
        unit: h.unit,
        qualityGrade: h.qualityGrade,
        rejectedQuantity: h.rejectedQuantity
          ? Number(h.rejectedQuantity)
          : undefined,
        acceptedQuantity: h.acceptedQuantity
          ? Number(h.acceptedQuantity)
          : undefined,
        responsibleUserId: h.responsibleUserId,
      })),
      satelliteObservations: field.satelliteImagery.map((s: any) => ({
        id: s.id,
        source: s.source,
        observationType: s.observationType,
        captureDate: s.captureDate,
        cloudCover: s.cloudCover ? Number(s.cloudCover) : undefined,
        ndvi: s.ndvi ? Number(s.ndvi) : undefined,
        evi: s.evi ? Number(s.evi) : undefined,
        imageUrl: s.imageUrl ?? undefined,
        status: s.status,
      })),
    };
  }
}
