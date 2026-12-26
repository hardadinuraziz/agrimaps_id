import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export type VegetationHealthLevel = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'CRITICAL';

export interface VegetationHealthAssessment {
  fieldId: string;
  fieldName: string;
  assessmentDate: Date;
  dataSource: string;
  modelVersion: string;
  ndvi: number | null;
  evi: number | null;
  healthLevel: VegetationHealthLevel;
  healthScore: number; // 0-100
  confidence: number; // 0-1
  trend: 'improving' | 'stable' | 'declining';
  limitations: string[];
  explanation: string;
  recommendations: string[];
}

interface RecentObservation {
  id: string;
  captureDate: Date;
  ndvi: number | null;
  evi: number | null;
  cloudCover: number | null;
  source: string;
}

@Injectable()
export class VegetationHealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private static MODEL_VERSION = 'veg-health-v1.0';

  async assessField(
    fieldId: string,
    userId: string,
  ): Promise<VegetationHealthAssessment> {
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

    const observations = await this.prisma.satelliteImagery.findMany({
      where: {
        fieldId,
        status: 'READY',
      },
      orderBy: { captureDate: 'desc' },
      take: 10,
    });

    if (observations.length === 0) {
      throw new NotFoundException(
        'No satellite observations available for this field. Vegetation health assessment requires satellite imagery data.',
      );
    }

    const latest = observations[0];
    const ndvi = latest.ndvi ? Number(latest.ndvi) : null;
    const evi = latest.evi ? Number(latest.evi) : null;

    const healthScore = this.calculateHealthScore(ndvi, evi);
    const healthLevel = this.classifyHealthLevel(healthScore);
    const trend = this.calculateTrend(observations);
    const confidence = this.calculateConfidence(latest, observations);

    const limitations: string[] = [];
    if (!ndvi) limitations.push('NDVI data not available in latest observation.');
    if (!evi) limitations.push('EVI data not available in latest observation.');
    if ((latest.cloudCover ?? 0) > 30) {
      limitations.push('High cloud cover may affect satellite data accuracy.');
    }
    if (observations.length < 3) {
      limitations.push('Limited historical observations reduce trend confidence.');
    }
    limitations.push(
      'Vegetation health is based on satellite spectral indices and does not replace ground-truth field inspection.',
    );

    const explanation = this.generateExplanation(
      healthLevel,
      healthScore,
      ndvi,
      evi,
      trend,
      latest.source,
    );

    const recommendations = this.generateRecommendations(
      healthLevel,
      ndvi,
      evi,
      trend,
    );

    return {
      fieldId,
      fieldName: field.name,
      assessmentDate: latest.captureDate,
      dataSource: latest.source,
      modelVersion: VegetationHealthService.MODEL_VERSION,
      ndvi,
      evi,
      healthLevel,
      healthScore,
      confidence,
      trend,
      limitations,
      explanation,
      recommendations,
    };
  }

  private calculateHealthScore(
    ndvi: number | null,
    evi: number | null,
  ): number {
    if (ndvi === null && evi === null) return 0;
    if (ndvi !== null && evi !== null) {
      return Math.round(((ndvi + evi) / 2) * 100);
    }
    const single = (ndvi !== null ? ndvi : evi) as number;
    return Math.round(single * 100);
  }

  private classifyHealthLevel(score: number): VegetationHealthLevel {
    if (score >= 80) return 'EXCELLENT';
    if (score >= 65) return 'GOOD';
    if (score >= 45) return 'FAIR';
    if (score >= 25) return 'POOR';
    return 'CRITICAL';
  }

  private calculateTrend(
    observations: RecentObservation[],
  ): 'improving' | 'stable' | 'declining' {
    if (observations.length < 2) return 'stable';

    const valid = observations
      .map((o) => ({ date: o.captureDate, ndvi: o.ndvi }))
      .filter((o) => o.ndvi !== null)
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (valid.length < 2) return 'stable';

    const first = valid[0].ndvi!;
    const last = valid[valid.length - 1].ndvi!;
    const change = (last - first) / Math.max(Math.abs(first), 0.001);

    if (change > 0.1) return 'improving';
    if (change < -0.1) return 'declining';
    return 'stable';
  }

  private calculateConfidence(
    latest: RecentObservation,
    observations: RecentObservation[],
  ): number {
    let confidence = 0.8;

    if ((latest.cloudCover ?? 0) > 30) confidence -= 0.2;
    if (latest.ndvi === null && latest.evi === null) confidence -= 0.3;
    if (observations.length < 3) confidence -= 0.1;

    return Math.max(0.1, Math.min(1, confidence));
  }

  private generateExplanation(
    level: VegetationHealthLevel,
    score: number,
    ndvi: number | null,
    evi: number | null,
    trend: string,
    source: string,
  ): string {
    const parts: string[] = [];
    parts.push(
      `Vegetation health for this field is assessed as ${level.toLowerCase()} (score: ${score}/100) based on ${source} satellite imagery.`,
    );
    if (ndvi !== null) {
      parts.push(`NDVI value: ${ndvi.toFixed(3)}.`);
    }
    if (evi !== null) {
      parts.push(`EVI value: ${evi.toFixed(3)}.`);
    }
    parts.push(`Recent trend: ${trend}.`);
    parts.push(
      'This assessment is derived from spectral vegetation indices and should be validated with field observations.',
    );
    return parts.join(' ');
  }

  private generateRecommendations(
    level: VegetationHealthLevel,
    ndvi: number | null,
    evi: number | null,
    trend: string,
  ): string[] {
    const recs: string[] = [];

    if (level === 'CRITICAL' || level === 'POOR') {
      recs.push(
        'Conduct field inspection to identify causes of vegetation stress (nutrient deficiency, water stress, disease, or pests).',
      );
      recs.push(
        'Consider soil analysis to check nutrient levels and pH balance.',
      );
    }
    if (trend === 'declining') {
      recs.push(
        'Monitor the field closely; vegetation health is trending downward.',
      );
    }
    if (ndvi !== null && ndvi < 0.3) {
      recs.push(
        'Low NDVI suggests sparse vegetation cover; verify planting status and crop emergence.',
      );
    }
    if (level === 'EXCELLENT' && trend === 'stable') {
      recs.push(
        'Vegetation health is optimal; continue current management practices.',
      );
    }
    if (recs.length === 0) {
      recs.push(
        'No specific recommendations; continue routine field monitoring.',
      );
    }
    return recs;
  }

  async listFieldAssessments(
    organizationId: string,
    userId: string,
    fieldId?: string,
  ): Promise<VegetationHealthAssessment[]> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: {
        ...(fieldId ? { id: fieldId } : {}),
        farm: { organizationId },
      },
      include: { farm: true },
    });

    const results: VegetationHealthAssessment[] = [];
    for (const field of fields) {
      try {
        const assessment = await this.assessField(field.id, userId);
        results.push(assessment);
      } catch {
        // Skip fields without satellite data
      }
    }
    return results;
  }
}
