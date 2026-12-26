import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export type CropRecommendationConfidence = 'HIGH' | 'MEDIUM' | 'LOW';

export interface CropRecommendation {
  fieldId: string;
  fieldName: string;
  recommendationDate: Date;
  dataSource: string[];
  modelVersion: string;
  recommendedCrops: Array<{
    cropVarietyId: string;
    cropName: string;
    scientificName: string | null;
    suitabilityScore: number; // 0-100
    confidence: CropRecommendationConfidence;
    reasoning: string;
    limitations: string[];
    optimalPhMin: number | null;
    optimalPhMax: number | null;
    waterRequirementMm: number | null;
    maturityDays: number | null;
  }>;
  soilAnalysis: {
    id: string;
    sampleDate: Date;
    phLevel: number | null;
    nitrogen: number | null;
    phosphorus: number | null;
    potassium: number | null;
    organicMatter: number | null;
    moistureContent: number | null;
  } | null;
  limitations: string[];
  explanation: string;
}

interface SoilAnalysisRow {
  id: string;
  sampleDate: Date;
  phLevel: number | null;
  nitrogen: number | null;
  phosphorus: number | null;
  potassium: number | null;
  organicMatter: number | null;
  moistureContent: number | null;
}

interface CropVarietyRow {
  id: string;
  name: string;
  scientificName: string | null;
  season: string | null;
  maturityDays: number | null;
  optimalPhMin: number | null;
  optimalPhMax: number | null;
  waterRequirementMm: number | null;
  description: string | null;
  status: string;
}

@Injectable()
export class CropRecommendationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private static MODEL_VERSION = 'crop-rec-v1.0';

  async recommendCrops(
    fieldId: string,
    userId: string,
  ): Promise<CropRecommendation> {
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

    const soilAnalysis = await this.prisma.soilAnalysis.findFirst({
      where: { fieldId },
      orderBy: { sampleDate: 'desc' },
    });

    const cropVarieties = await this.prisma.cropVariety.findMany({
      where: { status: 'ACTIVE' },
      include: { category: true },
    });

    const soil = soilAnalysis
      ? ({
          id: soilAnalysis.id,
          sampleDate: soilAnalysis.sampleDate,
          phLevel: soilAnalysis.phLevel ? Number(soilAnalysis.phLevel) : null,
          nitrogen: soilAnalysis.nitrogen
            ? Number(soilAnalysis.nitrogen)
            : null,
          phosphorus: soilAnalysis.phosphorus
            ? Number(soilAnalysis.phosphorus)
            : null,
          potassium: soilAnalysis.potassium
            ? Number(soilAnalysis.potassium)
            : null,
          organicMatter: soilAnalysis.organicMatter
            ? Number(soilAnalysis.organicMatter)
            : null,
          moistureContent: soilAnalysis.moistureContent
            ? Number(soilAnalysis.moistureContent)
            : null,
        } as SoilAnalysisRow)
      : null;

    const dataSource: string[] = [];
    if (soil) dataSource.push('Soil analysis');
    dataSource.push('Crop variety catalog');

    const limitations: string[] = [];
    if (!soil) {
      limitations.push(
        'No soil analysis available for this field. Recommendations are based on crop variety catalog only.',
      );
    }
    limitations.push(
      'Crop recommendations do not account for local weather patterns, market prices, or farmer preferences.',
    );
    limitations.push(
      'Validate recommendations with local agricultural extension services before planting.',
    );

    const recommendedCrops = this.scoreCropVarieties(
      cropVarieties,
      soil,
      limitations,
    );

    const explanation = this.generateExplanation(
      recommendedCrops,
      soil,
      field.areaHectares ? Number(field.areaHectares) : null,
    );

    return {
      fieldId,
      fieldName: field.name,
      recommendationDate: new Date(),
      dataSource,
      modelVersion: CropRecommendationService.MODEL_VERSION,
      recommendedCrops,
      soilAnalysis: soil,
      limitations,
      explanation,
    };
  }

  private scoreCropVarieties(
    varieties: CropVarietyRow[],
    soil: SoilAnalysisRow | null,
    limitations: string[],
  ): CropRecommendation['recommendedCrops'] {
    const scored = varieties.map((v) => {
      let score = 50; // base score
      const reasoning: string[] = [];
      const confLimits: string[] = [];

      if (soil) {
        if (v.optimalPhMin !== null && v.optimalPhMax !== null && soil.phLevel !== null) {
          if (soil.phLevel >= v.optimalPhMin && soil.phLevel <= v.optimalPhMax) {
            score += 25;
            reasoning.push(
              `Soil pH (${soil.phLevel}) is within optimal range for ${v.name}.`,
            );
          } else {
            score -= 15;
            reasoning.push(
              `Soil pH (${soil.phLevel}) is outside optimal range (${v.optimalPhMin}-${v.optimalPhMax}) for ${v.name}.`,
            );
            confLimits.push('Soil pH mismatch may reduce yield.');
          }
        }

        if (soil.nitrogen !== null) {
          if (soil.nitrogen > 20) {
            score += 10;
            reasoning.push('Adequate soil nitrogen levels.');
          } else {
            reasoning.push('Low soil nitrogen may require fertilization.');
          }
        }

        if (soil.organicMatter !== null) {
          if (soil.organicMatter > 3) {
            score += 10;
            reasoning.push('Good organic matter content.');
          } else {
            reasoning.push('Low organic matter; consider soil amendment.');
          }
        }
      } else {
        confLimits.push('No soil analysis data; suitability score is indicative only.');
      }

      if (v.waterRequirementMm !== null) {
        reasoning.push(
          `Water requirement: ${v.waterRequirementMm}mm.`,
        );
      }

      if (v.maturityDays !== null) {
        reasoning.push(
          `Maturity: ${v.maturityDays} days.`,
        );
      }

      const confidence: CropRecommendationConfidence =
        score >= 75 ? 'HIGH' : score >= 50 ? 'MEDIUM' : 'LOW';

      return {
        cropVarietyId: v.id,
        cropName: v.name,
        scientificName: v.scientificName,
        suitabilityScore: Math.max(0, Math.min(100, score)),
        confidence,
        reasoning: reasoning.join(' ') || 'No specific suitability factors identified.',
        limitations: confLimits,
        optimalPhMin: v.optimalPhMin ? Number(v.optimalPhMin) : null,
        optimalPhMax: v.optimalPhMax ? Number(v.optimalPhMax) : null,
        waterRequirementMm: v.waterRequirementMm,
        maturityDays: v.maturityDays,
      };
    });

    return scored.sort((a, b) => b.suitabilityScore - a.suitabilityScore);
  }

  private generateExplanation(
    crops: CropRecommendation['recommendedCrops'],
    soil: SoilAnalysisRow | null,
    areaHectares: number | null,
  ): string {
    const top = crops[0];
    if (!top) {
      return 'No active crop varieties available for recommendation.';
    }

    const parts: string[] = [];
    parts.push(
      `Based on ${soil ? 'soil analysis and ' : ''}crop variety catalog, ${top.cropName} is the most suitable recommendation (${top.suitabilityScore}/100, ${top.confidence} confidence).`,
    );

    if (top.reasoning) {
      parts.push(top.reasoning);
    }

    if (areaHectares) {
      parts.push(`Field area: ${areaHectares.toFixed(2)} hectares.`);
    }

    if (crops.length > 1) {
      parts.push(
        `Alternative options: ${crops.slice(1, 4).map((c) => c.cropName).join(', ')}.`,
      );
    }

    parts.push(
      'Consult with local agricultural experts before making final planting decisions.',
    );

    return parts.join(' ');
  }

  async listRecommendations(
    organizationId: string,
    userId: string,
    fieldId?: string,
  ): Promise<CropRecommendation[]> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: {
        ...(fieldId ? { id: fieldId } : {}),
        farm: { organizationId },
      },
      include: { farm: true },
    });

    const results: CropRecommendation[] = [];
    for (const field of fields) {
      try {
        const rec = await this.recommendCrops(field.id, userId);
        results.push(rec);
      } catch {
        // Skip fields that error
      }
    }
    return results;
  }
}
