import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export type DiseaseRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface DiseaseDetectionResult {
  fieldId: string;
  fieldName: string;
  cropCycleId: string | null;
  assessmentDate: Date;
  dataSource: string[];
  modelVersion: string;
  diseaseRisk: DiseaseRiskLevel;
  riskScore: number; // 0-100
  confidence: number; // 0-1
  detectedConditions: Array<{
    condition: string;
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
  cloudCover: number | null;
  source: string;
}

@Injectable()
export class DiseaseDetectionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private static MODEL_VERSION = 'disease-detect-v1.0';

  async assessDiseaseRisk(
    fieldId: string,
    userId: string,
  ): Promise<DiseaseDetectionResult> {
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
      dataSource.push('Satellite imagery (NDVI anomaly detection)');
    }
    dataSource.push('Crop cycle stage data');

    const latest = observations[0];
    const ndvi = latest?.ndvi ? Number(latest.ndvi) : null;

    const riskScore = this.calculateRiskScore(ndvi, observations, cropCycle);
    const diseaseRisk = this.classifyRiskLevel(riskScore);
    const confidence = this.calculateConfidence(observations, cropCycle);

    const detectedConditions = this.identifyConditions(
      ndvi,
      observations,
      cropCycle,
    );

    const limitations: string[] = [];
    if (!ndvi) {
      limitations.push('NDVI data not available; disease risk assessment is limited.');
    }
    if (observations.length === 0) {
      limitations.push(
        'No satellite observations available. Disease detection requires imagery data.',
      );
    }
    limitations.push(
      'Disease risk is estimated from vegetation indices and environmental factors; laboratory confirmation is required for definitive diagnosis.',
    );
    limitations.push(
      'Remote sensing cannot identify specific pathogens; it only indicates vegetation stress that may be disease-related.',
    );

    const explanation = this.generateExplanation(
      diseaseRisk,
      riskScore,
      ndvi,
      cropCycle,
      dataSource,
    );

    const recommendations = this.generateRecommendations(diseaseRisk, detectedConditions);

    return {
      fieldId,
      fieldName: field.name,
      cropCycleId: cropCycle?.id ?? null,
      assessmentDate: latest?.captureDate ?? new Date(),
      dataSource,
      modelVersion: DiseaseDetectionService.MODEL_VERSION,
      diseaseRisk,
      riskScore,
      confidence,
      detectedConditions,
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
    let score = 20; // base risk

    if (ndvi !== null) {
      if (ndvi < 0.3) score += 40;
      else if (ndvi < 0.5) score += 20;
    }

    // Check for sudden NDVI drops (potential disease onset)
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
        if (drop > 0.15) score += 30;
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
        score += 10; // Higher risk during active growth
      }
    }

    return Math.max(0, Math.min(100, score));
  }

  private classifyRiskLevel(score: number): DiseaseRiskLevel {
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

  private identifyConditions(
    ndvi: number | null,
    observations: RecentObservation[],
    cropCycle: any,
  ): DiseaseDetectionResult['detectedConditions'] {
    const conditions: DiseaseDetectionResult['detectedConditions'] = [];

    if (ndvi !== null && ndvi < 0.4) {
      conditions.push({
        condition: 'Vegetation stress (possible disease)',
        likelihood: ndvi < 0.3 ? 'HIGH' : 'MEDIUM',
        indicators: [`NDVI below 0.4 (current: ${ndvi.toFixed(3)})`],
        recommendedAction: 'Inspect field for disease symptoms; collect leaf samples for laboratory analysis.',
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
        if (trend < -0.2) {
          conditions.push({
            condition: 'Rapid vegetation decline',
            likelihood: 'MEDIUM',
            indicators: [
              `NDVI dropped ${(Math.abs(trend) * 100).toFixed(1)}% over recent observations`,
            ],
            recommendedAction: 'Investigate sudden vegetation decline; check for disease, pest, or water stress.',
          });
        }
      }
    }

    if (conditions.length === 0) {
      conditions.push({
        condition: 'No significant disease indicators detected',
        likelihood: 'LOW',
        indicators: ['Vegetation indices within normal range'],
        recommendedAction: 'Continue routine monitoring.',
      });
    }

    return conditions;
  }

  private generateExplanation(
    risk: DiseaseRiskLevel,
    score: number,
    ndvi: number | null,
    cropCycle: any,
    dataSource: string[],
  ): string {
    const parts: string[] = [];
    parts.push(
      `Disease risk assessment for this field: ${risk} (score: ${score}/100).`,
    );
    if (ndvi !== null) {
      parts.push(`Latest NDVI: ${ndvi.toFixed(3)}.`);
    }
    if (cropCycle) {
      parts.push(`Crop cycle stage: ${cropCycle.lifecycleStage ?? 'unknown'}.`);
    }
    parts.push(`Data sources: ${dataSource.join(', ')}.`);
    parts.push(
      'This is a remote-sensing-based risk estimate, not a clinical diagnosis. Confirm with field inspection and laboratory testing.',
    );
    return parts.join(' ');
  }

  private generateRecommendations(
    risk: DiseaseRiskLevel,
    conditions: DiseaseDetectionResult['detectedConditions'],
  ): string[] {
    const recs: string[] = [];

    if (risk === 'CRITICAL' || risk === 'HIGH') {
      recs.push(
        'Immediate field inspection recommended; prioritize affected areas.',
      );
      recs.push(
        'Collect plant samples for laboratory pathogen identification.',
      );
      recs.push(
        'Consider consulting a plant pathologist or agricultural extension officer.',
      );
    }
    if (risk === 'MEDIUM') {
      recs.push(
        'Increase monitoring frequency; inspect fields weekly for disease symptoms.',
      );
    }
    if (risk === 'LOW') {
      recs.push(
        'Continue routine monitoring; no immediate action required.',
      );
    }

    const stressConditions = conditions.filter(
      (c) => c.likelihood === 'HIGH' || c.likelihood === 'MEDIUM',
    );
    if (stressConditions.length > 0) {
      recs.push(
        'Review irrigation and fertilization practices to reduce plant stress.',
      );
    }

    return recs;
  }

  async listDiseaseAssessments(
    organizationId: string,
    userId: string,
    fieldId?: string,
  ): Promise<DiseaseDetectionResult[]> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: {
        ...(fieldId ? { id: fieldId } : {}),
        farm: { organizationId },
      },
      include: { farm: true },
    });

    const results: DiseaseDetectionResult[] = [];
    for (const field of fields) {
      try {
        const result = await this.assessDiseaseRisk(field.id, userId);
        results.push(result);
      } catch {
        // Skip fields without data
      }
    }
    return results;
  }
}
