import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export type IrrigationUrgency = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IrrigationRecommendation {
  fieldId: string;
  fieldName: string;
  cropCycleId: string | null;
  recommendationDate: Date;
  dataSource: string[];
  modelVersion: string;
  urgency: IrrigationUrgency;
  waterRequirementMm: number | null;
  confidence: number; // 0-1
  soilMoisture: number | null;
  weatherForecast: {
    precipitationExpectedMm: number | null;
    temperatureHigh: number | null;
    source: string | null;
  };
  limitations: string[];
  explanation: string;
  recommendations: string[];
}

interface RecentObservation {
  id: string;
  captureDate: Date;
  ndvi: number | null;
  source: string;
}

@Injectable()
export class IrrigationRecommendationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private static MODEL_VERSION = 'irrigation-rec-v1.0';

  async recommendIrrigation(
    fieldId: string,
    userId: string,
  ): Promise<IrrigationRecommendation> {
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

    const cropCycle = await this.prisma.cropCycle.findFirst({
      where: { fieldId },
      orderBy: { createdAt: 'desc' },
    });

    const soilAnalysis = await this.prisma.soilAnalysis.findFirst({
      where: { fieldId },
      orderBy: { sampleDate: 'desc' },
    });

    const observations = await this.prisma.satelliteImagery.findMany({
      where: {
        fieldId,
        status: 'READY',
      },
      orderBy: { captureDate: 'desc' },
      take: 5,
    });

    const integration = await this.prisma.integration.findFirst({
      where: {
        organizationId: field.farm.organizationId,
        type: 'WEATHER',
        status: 'CONNECTED',
      },
    });

    const dataSource: string[] = [];
    if (soilAnalysis) dataSource.push('Soil analysis (moisture content)');
    if (observations.length > 0) dataSource.push('Satellite imagery (vegetation stress)');
    if (integration) dataSource.push(`${integration.provider} weather integration`);
    if (cropCycle) dataSource.push('Crop cycle growth stage');

    const latestObs = observations[0];
    const ndvi = latestObs?.ndvi ? Number(latestObs.ndvi) : null;
    const soilMoisture = soilAnalysis?.moistureContent
      ? Number(soilAnalysis.moistureContent)
      : null;

    const urgency = this.calculateUrgency(ndvi, soilMoisture, cropCycle, integration);
    const waterRequirementMm = this.calculateWaterRequirement(
      urgency,
      cropCycle,
      soilAnalysis,
    );
    const confidence = this.calculateConfidence(soilAnalysis, observations, integration);

    const limitations: string[] = [];
    if (!soilMoisture) {
      limitations.push(
        'No recent soil moisture data; irrigation recommendation is based on limited indicators.',
      );
    }
    if (!integration) {
      limitations.push(
        'No connected weather integration; precipitation forecast is unavailable.',
      );
    }
    if (!ndvi) {
      limitations.push(
        'No satellite vegetation data; crop water stress cannot be assessed remotely.',
      );
    }
    limitations.push(
      'Irrigation recommendations are estimates; actual water needs vary by soil type, weather, and crop variety.',
    );
    limitations.push(
      'Verify with soil moisture sensors and local evapotranspiration data before irrigating.',
    );

    const weatherForecast = integration
      ? {
          precipitationExpectedMm: null,
          temperatureHigh: null,
          source: integration.provider,
        }
      : {
          precipitationExpectedMm: null,
          temperatureHigh: null,
          source: null,
        };

    const explanation = this.generateExplanation(
      urgency,
      waterRequirementMm,
      soilMoisture,
      ndvi,
      cropCycle,
      dataSource,
    );

    const recommendations = this.generateRecommendations(
      urgency,
      waterRequirementMm,
      soilMoisture,
      weatherForecast,
    );

    return {
      fieldId,
      fieldName: field.name,
      cropCycleId: cropCycle?.id ?? null,
      recommendationDate: new Date(),
      dataSource,
      modelVersion: IrrigationRecommendationService.MODEL_VERSION,
      urgency,
      waterRequirementMm,
      confidence,
      soilMoisture,
      weatherForecast,
      limitations,
      explanation,
      recommendations,
    };
  }

  private calculateUrgency(
    ndvi: number | null,
    soilMoisture: number | null,
    cropCycle: any,
    integration: any,
  ): IrrigationUrgency {
    let score = 0;

    if (soilMoisture !== null) {
      if (soilMoisture < 15) score += 40;
      else if (soilMoisture < 25) score += 20;
    }

    if (ndvi !== null) {
      if (ndvi < 0.4) score += 30;
      else if (ndvi < 0.55) score += 15;
    }

    if (cropCycle) {
      const stage = cropCycle.lifecycleStage;
      if (
        stage === 'VEGETATIVE_GROWTH' ||
        stage === 'FLOWERING' ||
        stage === 'FRUIT_DEVELOPMENT'
      ) {
        score += 15;
      }
    }

    if (score >= 70) return 'CRITICAL';
    if (score >= 50) return 'HIGH';
    if (score >= 30) return 'MEDIUM';
    if (score >= 10) return 'LOW';
    return 'NONE';
  }

  private calculateWaterRequirement(
    urgency: IrrigationUrgency,
    cropCycle: any,
    soilAnalysis: any,
  ): number | null {
    if (urgency === 'NONE') return 0;

    let baseMm = 25;
    if (urgency === 'LOW') baseMm = 15;
    if (urgency === 'MEDIUM') baseMm = 30;
    if (urgency === 'HIGH') baseMm = 45;
    if (urgency === 'CRITICAL') baseMm = 60;

    // Adjust for crop stage
    if (cropCycle) {
      const stage = cropCycle.lifecycleStage;
      if (stage === 'FLOWERING' || stage === 'FRUIT_DEVELOPMENT') {
        baseMm *= 1.25;
      }
      if (stage === 'PLANTING' || stage === 'GERMINATION') {
        baseMm *= 1.15;
      }
    }

    return Math.round(baseMm);
  }

  private calculateConfidence(
    soilAnalysis: any,
    observations: RecentObservation[],
    integration: any,
  ): number {
    let confidence = 0.6;
    if (soilAnalysis) confidence += 0.2;
    if (observations.length > 0) confidence += 0.1;
    if (integration) confidence += 0.1;
    return Math.max(0.1, Math.min(1, confidence));
  }

  private generateExplanation(
    urgency: IrrigationUrgency,
    waterMm: number | null,
    soilMoisture: number | null,
    ndvi: number | null,
    cropCycle: any,
    dataSource: string[],
  ): string {
    const parts: string[] = [];
    parts.push(
      `Irrigation urgency: ${urgency}.`,
    );
    if (waterMm !== null) {
      parts.push(`Estimated water requirement: ${waterMm}mm.`);
    }
    if (soilMoisture !== null) {
      parts.push(`Soil moisture: ${soilMoisture.toFixed(1)}%.`);
    }
    if (ndvi !== null) {
      parts.push(`Vegetation NDVI: ${ndvi.toFixed(3)}.`);
    }
    if (cropCycle) {
      parts.push(`Crop stage: ${cropCycle.lifecycleStage ?? 'unknown'}.`);
    }
    parts.push(`Data sources: ${dataSource.join(', ')}.`);
    parts.push(
      'Irrigation decisions should be based on field-verified soil moisture and weather conditions.',
    );
    return parts.join(' ');
  }

  private generateRecommendations(
    urgency: IrrigationUrgency,
    waterMm: number | null,
    soilMoisture: number | null,
    forecast: IrrigationRecommendation['weatherForecast'],
  ): string[] {
    const recs: string[] = [];

    if (urgency === 'CRITICAL') {
      recs.push(
        'Immediate irrigation recommended; soil moisture is critically low.',
      );
    } else if (urgency === 'HIGH') {
      recs.push(
        'Irrigation recommended within 1-2 days; soil moisture is low.',
      );
    } else if (urgency === 'MEDIUM') {
      recs.push(
        'Plan irrigation within 3-5 days; monitor soil moisture closely.',
      );
    } else if (urgency === 'LOW') {
      recs.push(
        'Irrigation may be needed within a week; continue monitoring.',
      );
    } else {
      recs.push(
        'No irrigation needed at this time; soil moisture is adequate.',
      );
    }

    if (waterMm !== null && waterMm > 0) {
      recs.push(`Apply approximately ${waterMm}mm of water per hectare.`);
    }

    if (soilMoisture !== null && soilMoisture < 20) {
      recs.push(
        'Consider mulching or conservation tillage to reduce evaporation.',
      );
    }

    if (forecast.precipitationExpectedMm !== null && forecast.precipitationExpectedMm > 10) {
      recs.push(
        `Rainfall expected (${forecast.precipitationExpectedMm}mm); delay irrigation if precipitation occurs.`,
      );
    }

    return recs;
  }

  async listIrrigationRecommendations(
    organizationId: string,
    userId: string,
    fieldId?: string,
  ): Promise<IrrigationRecommendation[]> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: {
        ...(fieldId ? { id: fieldId } : {}),
        farm: { organizationId },
      },
      include: { farm: true },
    });

    const results: IrrigationRecommendation[] = [];
    for (const field of fields) {
      try {
        const result = await this.recommendIrrigation(field.id, userId);
        results.push(result);
      } catch {
        // Skip fields that error
      }
    }
    return results;
  }
}
