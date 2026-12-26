import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface NDVITrend {
  fieldId: string;
  fieldName: string;
  observations: Array<{
    id: string;
    captureDate: Date;
    ndvi: number;
    evi?: number;
    cloudCover?: number;
    source: string;
    observationType: string;
  }>;
  trend: 'improving' | 'stable' | 'declining';
  avgNDVI: number;
  minNDVI: number;
  maxNDVI: number;
}

export interface SatelliteAnomaly {
  fieldId: string;
  fieldName: string;
  observationId: string;
  captureDate: Date;
  ndvi: number;
  baselineNDVI: number;
  deviation: number;
  severity: 'low' | 'medium' | 'high';
  type: 'vegetation_stress' | 'vegetation_boost';
}

@Injectable()
export class SatelliteAnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async getFieldNDVITrend(fieldId: string, userId: string, days = 90): Promise<NDVITrend> {
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: { farm: true },
    });

    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.organizationAccess.requireMembership(
      field.farm.organizationId,
      userId,
    );

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const observations = await this.prisma.satelliteImagery.findMany({
      where: {
        fieldId,
        status: 'READY',
        captureDate: { gte: cutoff },
      },
      orderBy: { captureDate: 'asc' },
    });

    const ndviValues = observations
      .filter((o: any) => o.ndvi !== null && o.ndvi !== undefined)
      .map((o: any) => Number(o.ndvi));

    const avgNDVI =
      ndviValues.length > 0
        ? ndviValues.reduce((a: number, b: number) => a + b, 0) / ndviValues.length
        : 0;
    const minNDVI = ndviValues.length > 0 ? Math.min(...ndviValues) : 0;
    const maxNDVI = ndviValues.length > 0 ? Math.max(...ndviValues) : 0;

    let trend: 'improving' | 'stable' | 'declining' = 'stable';
    if (ndviValues.length >= 2) {
      const first = ndviValues[0];
      const last = ndviValues[ndviValues.length - 1];
      const change = last - first;
      if (change > 0.05) trend = 'improving';
      else if (change < -0.05) trend = 'declining';
    }

    return {
      fieldId,
      fieldName: field.name,
      observations: observations
        .filter((o: any) => o.ndvi !== null)
        .map((o: any) => ({
          id: o.id,
          captureDate: o.captureDate,
          ndvi: Number(o.ndvi),
          evi: o.evi ? Number(o.evi) : undefined,
          cloudCover: o.cloudCover ? Number(o.cloudCover) : undefined,
          source: o.source,
          observationType: o.observationType,
        })),
      trend,
      avgNDVI: Math.round(avgNDVI * 10000) / 10000,
      minNDVI: Math.round(minNDVI * 10000) / 10000,
      maxNDVI: Math.round(maxNDVI * 10000) / 10000,
    };
  }

  async getFarmNDVISummary(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: {
        farm: { organizationId },
      },
      include: {
        satelliteImagery: {
          where: { status: 'READY' },
          orderBy: { captureDate: 'desc' },
          take: 10,
        },
      },
    });

    const fieldSummaries = fields.map((f: any) => {
      const ndviValues = f.satelliteImagery
        .filter((o: any) => o.ndvi !== null && o.ndvi !== undefined)
        .map((o: any) => Number(o.ndvi));

      const latest = f.satelliteImagery.find(
        (o: any) => o.ndvi !== null && o.ndvi !== undefined,
      );

      return {
        fieldId: f.id,
        fieldName: f.name,
        latestNDVI: latest ? Number(latest.ndvi) : null,
        latestDate: latest ? latest.captureDate : null,
        observationCount: f.satelliteImagery.length,
        avgNDVI:
          ndviValues.length > 0
            ? ndviValues.reduce((a: number, b: number) => a + b, 0) / ndviValues.length
            : null,
      };
    });

    return {
      fields: fieldSummaries,
      totalFields: fieldSummaries.length,
      fieldsWithData: fieldSummaries.filter((f: any) => f.latestNDVI !== null).length,
    };
  }

  async detectNDVIAnomalies(organizationId: string, userId: string, threshold = 0.2) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: { farm: { organizationId } },
      include: {
        satelliteImagery: {
          where: { status: 'READY' },
          orderBy: { captureDate: 'asc' },
        },
      },
    });

    const anomalies: SatelliteAnomaly[] = [];

    for (const field of fields) {
      const obs = (field as any).satelliteImagery.filter(
        (o: any) => o.ndvi !== null && o.ndvi !== undefined,
      );
      if (obs.length < 3) continue;

      const ndviValues = obs.map((o: any) => Number(o.ndvi));
      const baseline = ndviValues.reduce((a: number, b: number) => a + b, 0) / ndviValues.length;
      const stdDev = Math.sqrt(
        ndviValues.reduce((sum: number, v: number) => sum + Math.pow(v - baseline, 2), 0) /
          ndviValues.length,
      );

      for (const o of obs) {
        const deviation = Number(o.ndvi) - baseline;
        if (Math.abs(deviation) > threshold + stdDev) {
          anomalies.push({
            fieldId: (field as any).id,
            fieldName: (field as any).name,
            observationId: o.id,
            captureDate: o.captureDate,
            ndvi: Number(o.ndvi),
            baselineNDVI: Math.round(baseline * 10000) / 10000,
            deviation: Math.round(deviation * 10000) / 10000,
            severity:
              Math.abs(deviation) > threshold * 2
                ? 'high'
                : Math.abs(deviation) > threshold * 1.5
                  ? 'medium'
                  : 'low',
            type:
              deviation > 0 ? 'vegetation_boost' : 'vegetation_stress',
          });
        }
      }
    }

    return {
      anomalies,
      totalAnomalies: anomalies.length,
      threshold,
    };
  }

  async getSatelliteObservationHistory(
    organizationId: string,
    userId: string,
    fieldId?: string,
  ) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    return this.prisma.satelliteImagery.findMany({
      where: {
        field: { farm: { organizationId } },
        ...(fieldId ? { fieldId } : {}),
      },
      orderBy: { captureDate: 'desc' },
      include: {
        field: { select: { id: true, name: true, fieldCode: true } },
      },
    });
  }
}