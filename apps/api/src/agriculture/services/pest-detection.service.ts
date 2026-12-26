import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export type PestRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface PestDetectionResult {
  fieldId: string;
  fieldName: string;
  cropCycleId: string | null;
  assessmentDate: Date;
  dataSource: string[];
  modelVersion: string;
  pestRisk: PestRiskLevel;
  riskScore: number; // 0-100
  confidence: number; // 0-1
  detectedPests: Array<{
    pest: string;
    likelihood: 'LOW' | 'MEDIUM' | 'HIGH';
    indicators: string[];
    recommendedAction: string;
  }>;
  limitations: string[];
  explanation: string;
  recommendations: string[];
}

interface RecentObservation {
  id: string;
  captureDate: Date;
  ndvi: number | null;
  evi: number | null;
  source: string;
}

@Injectable()
export class PestDetectionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private static MODEL_VERSION = 'pest-detect-v1.0';

  async assessPestRisk(
    fieldId: string,
    userId: string,
  ): Promise<PestDetectionResult> {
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

    const observations = await this.prisma.satelliteImagery.findMany({
      where: {
        fieldId,
        status: 'READY',
      },
      orderBy: { captureDate: 'desc' },
      take: 10,
    });

    const dataSource: string[] = [];
    if (observations.length > 0) {
      dataSource.push('Satellite imagery (vegetation stress patterns)');
    }
    dataSource.push('Crop cycle stage data');

    const latest = observations[0];
    const ndvi = latest?.ndvi ? Number(latest.ndvi) : null;

    const riskScore = this.calculateRiskScore(ndvi, observations, cropCycle);
    const pestRisk = this.classifyRiskLevel(riskScore);
    const confidence = this.calculateConfidence(observations, cropCycle);

    const detectedPests = this.identifyPests(ndvi, observations, cropCycle);

    const limitations: string[] = [];
    if (!ndvi) {
      limitations.push(
        'NDVI data not available; pest risk assessment is limited.',
      );
    }
    if (observations.length === 0) {
      limitations.push(
        'No satellite observations available. Pest detection requires imagery data.',
      );
    }
    limitations.push(
      'Pest risk is estimated from vegetation stress patterns; visual field inspection is required for pest identification.',
    );
    limitations.push(
      'Remote sensing cannot identify specific pest species; it only indicates vegetation damage that may be pest-related.',
    );

    const explanation = this.generateExplanation(
      pestRisk,
      riskScore,
      ndvi,
      cropCycle,
      dataSource,
    );

    const recommendations = this.generateRecommendations(pestRisk, detectedPests);

    return {
      fieldId,
      fieldName: field.name,
      cropCycleId: cropCycle?.id ?? null,
      assessmentDate: latest?.captureDate ?? new Date(),
      dataSource,
      modelVersion: PestDetectionService.MODEL_VERSION,
      pestRisk,
      riskScore,
      confidence,
      detectedPests,
      limitations,
      explanation,
      recommendations,
    };
  }

  private calculateRiskScore(
    ndvi: number | null,
    observations: RecentObservation[],
    cropCycle: any,
  ): number {
    let score = 15; // base risk

    if (ndvi !== null) {
      if (ndvi < 0.35) score += 35;
      else if (ndvi < 0.55) score += 15;
    }

    // Check for patchy NDVI decline (potential pest hotspots)
    if (observations.length >= 2) {
      const sorted = [...observations].sort(
        (a, b) => a.captureDate.getTime() - b.captureDate.getTime(),
      );
      const recentNdvi = sorted
        .map((o) => o.ndvi)
        .filter((n) => n !== null)
        .map((n) => Number(n));
      if (recentNdvi.length >= 2) {
        const drop = recentNdvi[recentNdvi.length - 2] - recentNdvi[recentNdvi.length - 1];
        if (drop > 0.1) score += 25;
      }
    }

    // Crop cycle stage factor
    if (cropCycle) {
      const stage = cropCycle.lifecycleStage;
      if (
        stage === 'VEGETATIVE_GROWTH' ||
        stage === 'FLOWERING' ||
        stage === 'FRUIT_DEVELOPMENT'
      ) {
        score += 10;
      }
    }

    return Math.max(0, Math.min(100, score));
  }

  private classifyRiskLevel(score: number): PestRiskLevel {
    if (score >= 75) return 'CRITICAL';
    if (score >= 55) return 'HIGH';
    if (score >= 35) return 'MEDIUM';
    return 'LOW';
  }

  private calculateConfidence(
    observations: RecentObservation[],
    cropCycle: any,
  ): number {
    let confidence = 0.7;
    if (observations.length === 0) confidence -= 0.3;
    if (observations.length < 3) confidence -= 0.1;
    if (!cropCycle) confidence -= 0.1;
    return Math.max(0.1, Math.min(1, confidence));
  }

  private identifyPests(
    ndvi: number | null,
    observations: RecentObservation[],
    cropCycle: any,
  ): PestDetectionResult['detectedPests'] {
    const pests: PestDetectionResult['detectedPests'] = [];

    if (ndvi !== null && ndvi < 0.45) {
      pests.push({
        pest: 'Foliage-feeding pests (suspected)',
        likelihood: ndvi < 0.35 ? 'HIGH' : 'MEDIUM',
        indicators: [
          `NDVI below 0.45 (current: ${ndvi.toFixed(3)}) suggests possible foliage damage`,
        ],
        recommendedAction: 'Inspect leaves for chewing damage, holes, or skeletonization; identify pest species.',
      });
    }

    if (observations.length >= 3) {
      const sorted = [...observations].sort(
        (a, b) => a.captureDate.getTime() - b.captureDate.getTime(),
      );
      const recent = sorted.slice(-3);
      const ndviValues = recent
        .map((o) => o.ndvi)
        .filter((n) => n !== null)
        .map((n) => Number(n));
      if (ndviValues.length >= 2) {
        const trend =
          (ndviValues[ndviValues.length - 1] - ndviValues[0]) /
          Math.max(Math.abs(ndviValues[0]), 0.001);
        if (trend < -0.15) {
          pests.push({
            pest: 'Progressive crop damage (suspected)',
            likelihood: 'MEDIUM',
            indicators: [
              `NDVI declining ${(Math.abs(trend) * 100).toFixed(1)}% over recent observations`,
            ],
            recommendedAction: 'Monitor for spreading pest infestation; consider targeted scouting.',
          });
        }
      }
    }

    if (pests.length === 0) {
      pests.push({
        pest: 'No significant pest indicators detected',
        likelihood: 'LOW',
        indicators: ['Vegetation indices within normal range'],
        recommendedAction: 'Continue routine field monitoring.',
      });
    }

    return pests;
  }

  private generateExplanation(
    risk: PestRiskLevel,
    score: number,
    ndvi: number | null,
    cropCycle: any,
    dataSource: string[],
  ): string {
    const parts: string[] = [];
    parts.push(
      `Pest risk assessment for this field: ${risk} (score: ${score}/100).`,
    );
    if (ndvi !== null) {
      parts.push(`Latest NDVI: ${ndvi.toFixed(3)}.`);
    }
    if (cropCycle) {
      parts.push(`Crop cycle stage: ${cropCycle.lifecycleStage ?? 'unknown'}.`);
    }
    parts.push(`Data sources: ${dataSource.join(', ')}.`);
    parts.push(
      'This is a remote-sensing-based risk estimate, not a pest identification. Confirm with field scouting and visual inspection.',
    );
    return parts.join(' ');
  }

  private generateRecommendations(
    risk: PestRiskLevel,
    pests: PestDetectionResult['detectedPests'],
  ): string[] {
    const recs: string[] = [];

    if (risk === 'CRITICAL' || risk === 'HIGH') {
      recs.push(
        'Immediate field scouting recommended; inspect crop canopy for pest presence.',
      );
      recs.push(
        'Identify pest species before applying any control measures.',
      );
      recs.push(
        'Consult with integrated pest management (IPM) specialist.',
      );
    }
    if (risk === 'MEDIUM') {
      recs.push(
        'Increase scouting frequency; check field margins and hotspots.',
      );
    }
    if (risk === 'LOW') {
      recs.push(
        'Continue routine monitoring; no immediate action required.',
      );
    }

    const highLikelihood = pests.filter((p) => p.likelihood === 'HIGH');
    if (highLikelihood.length > 0) {
      recs.push(
        'High likelihood of pest presence; prioritize inspection of affected zones.',
      );
    }

    return recs;
  }

  async listPestAssessments(
    organizationId: string,
    userId: string,
    fieldId?: string,
  ): Promise<PestDetectionResult[]> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: {
        ...(fieldId ? { id: fieldId } : {}),
        farm: { organizationId },
      },
      include: { farm: true },
    });

    const results: PestDetectionResult[] = [];
    for (const field of fields) {
      try {
        const result = await this.assessPestRisk(field.id, userId);
        results.push(result);
      } catch {
        // Skip fields without data
      }
    }
    return results;
  }
}
