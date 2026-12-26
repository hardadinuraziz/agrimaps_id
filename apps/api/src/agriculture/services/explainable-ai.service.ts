import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface AIExplanation {
  predictionId: string;
  predictionType: string;
  dataSource: string[];
  analysisTimestamp: Date;
  modelVersion: string;
  confidence: number | null;
  result: any;
  limitations: string[];
  explanation: string;
  recommendation: string;
  inputData: any;
}

export interface AIInsightSummary {
  fieldId: string;
  fieldName: string;
  predictions: AIExplanation[];
  overallAssessment: string;
  priorityActions: string[];
  generatedAt: Date;
}

@Injectable()
export class ExplainableAIService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private static MODEL_VERSION = 'explainable-ai-v1.0';

  async explainPrediction(
    predictionId: string,
    userId: string,
  ): Promise<AIExplanation> {
    const prediction = await this.prisma.aiPrediction.findUnique({
      where: { id: predictionId },
      include: {
        field: { include: { farm: true } },
        modelVersion: true,
      },
    });
    if (!prediction) {
      throw new NotFoundException('AI prediction not found.');
    }

    await this.organizationAccess.requireMembership(
      prediction.organizationId,
      userId,
    );

    const dataSource: string[] = [];
    if (prediction.fieldId) dataSource.push('Field data');
    if (prediction.cropCycleId) dataSource.push('Crop cycle data');
    if (prediction.inputData && Object.keys(prediction.inputData).length > 0) {
      dataSource.push('Input parameters');
    }
    dataSource.push(`AI model: ${prediction.modelVersionId ?? 'default'}`);

    const modelVersion = prediction.modelVersion
      ? `${prediction.modelVersion.name} v${prediction.modelVersion.version}`
      : 'default model';
    const confidence = prediction.confidence
      ? Number(prediction.confidence)
      : null;

    const limitations: string[] = [];
    if (!confidence) {
      limitations.push('Confidence score not available for this prediction.');
    }
    if (!prediction.fieldId) {
      limitations.push('Prediction is not tied to a specific field; contextual accuracy may be limited.');
    }
    limitations.push(
      'AI predictions are decision support tools, not replacements for expert judgment.',
    );
    limitations.push(
      'Prediction accuracy depends on input data quality and model calibration.',
    );

    const explanation = this.generateExplanation(
      prediction,
      confidence,
      dataSource,
    );

    const recommendation = this.generateRecommendation(
      prediction,
      confidence,
    );

    return {
      predictionId,
      predictionType: prediction.type,
      dataSource,
      analysisTimestamp: prediction.predictedAt ?? prediction.createdAt,
      modelVersion,
      confidence,
      result: prediction.result ?? {},
      limitations,
      explanation,
      recommendation,
      inputData: prediction.inputData ?? {},
    };
  }

  async getAIInsightSummary(
    fieldId: string,
    userId: string,
  ): Promise<AIInsightSummary> {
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

    const predictions = await this.prisma.aiPrediction.findMany({
      where: {
        fieldId,
        status: 'COMPLETED',
      },
      include: { modelVersion: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const explained: AIExplanation[] = [];
    for (const pred of predictions) {
      try {
        const exp = await this.explainPrediction(pred.id, userId);
        explained.push(exp);
      } catch {
        // Skip predictions that can't be explained
      }
    }

    const priorityActions: string[] = [];
    const highRisk = explained.filter((e) => e.confidence !== null && e.confidence < 0.5);
    if (highRisk.length > 0) {
      priorityActions.push(
        `${highRisk.length} prediction(s) have low confidence; review inputs or retrain model.`,
      );
    }
    const pending = await this.prisma.aiPrediction.count({
      where: { fieldId, status: 'PENDING' },
    });
    if (pending > 0) {
      priorityActions.push(`${pending} prediction(s) awaiting processing.`);
    }
    if (priorityActions.length === 0) {
      priorityActions.push('No immediate actions required. All predictions are current.');
    }

    const overallAssessment = explained.length > 0
      ? `AI analysis available for ${explained.length} completed prediction(s) across ${dataSourceCount(explained)} data sources.`
      : 'No completed AI predictions available for this field.';

    return {
      fieldId,
      fieldName: field.name,
      predictions: explained,
      overallAssessment,
      priorityActions,
      generatedAt: new Date(),
    };
  }

  private generateExplanation(
    prediction: any,
    confidence: number | null,
    dataSource: string[],
  ): string {
    const parts: string[] = [];
    parts.push(
      `Prediction type: ${prediction.type}.`,
    );
    parts.push(
      `Status: ${prediction.status}.`,
    );
    if (prediction.result && Object.keys(prediction.result).length > 0) {
      parts.push(`Result contains ${Object.keys(prediction.result).length} data point(s).`);
    }
    if (confidence !== null) {
      parts.push(`Model confidence: ${(confidence * 100).toFixed(1)}%.`);
    } else {
      parts.push('Confidence score not reported by model.');
    }
    parts.push(`Data sources: ${dataSource.join(', ')}.`);
    parts.push(
      'Review the result in context of field conditions and local expertise before acting.',
    );
    return parts.join(' ');
  }

  private generateRecommendation(
    prediction: any,
    confidence: number | null,
  ): string {
    if (confidence !== null && confidence >= 0.75) {
      return 'High-confidence prediction. Consider acting on this result with standard field verification.';
    }
    if (confidence !== null && confidence >= 0.5) {
      return 'Medium-confidence prediction. Use as supporting evidence; verify with field observations.';
    }
    if (confidence !== null && confidence < 0.5) {
      return 'Low-confidence prediction. Do not act on this result alone; collect additional field data.';
    }
    return 'Confidence not available. Validate with field observations before making decisions.';
  }

  async listExplainedPredictions(
    organizationId: string,
    userId: string,
    fieldId?: string,
    type?: string,
  ): Promise<AIExplanation[]> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const predictions = await this.prisma.aiPrediction.findMany({
      where: {
        organizationId,
        ...(fieldId ? { fieldId } : {}),
        ...(type ? { type } : {}),
        status: 'COMPLETED',
      },
      include: {
        field: { include: { farm: true } },
        modelVersion: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const results: AIExplanation[] = [];
    for (const pred of predictions) {
      try {
        const exp = await this.explainPrediction(pred.id, userId);
        results.push(exp);
      } catch {
        // Skip
      }
    }
    return results;
  }
}

function dataSourceCount(explained: AIExplanation[]): number {
  const sources = new Set<string>();
  for (const e of explained) {
    for (const s of e.dataSource) {
      sources.add(s);
    }
  }
  return sources.size;
}
