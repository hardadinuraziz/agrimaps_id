import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import type {
  AIPredictionStatus,
  AIPredictionType,
  CreatePredictionDto,
  CreatePredictionResult,
  DecisionCenterInsight,
  DecisionCenterSummary,
  DecisionPriority,
  EvaluatePredictionDto,
  GetPredictionResult,
  ListPredictionFilters,
  PredictionListResult,
  PredictionStats,
  UpdatePredictionResultDto,
} from './ai-decision-support.dto.js';

const VALID_TYPES: Array<string> = [
  'YIELD_FORECAST',
  'DISEASE_RISK',
  'WATER_REQUIREMENT',
  'PRICE_FORECAST',
  'NDVI_ANOMALY',
  'HARVEST_ESTIMATE',
  'IRRIGATION_RECOMMENDATION',
  'FERTILIZER_RECOMMENDATION',
];

@Injectable()
export class AIDecisionSupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);
  }

  async createPrediction(
    organizationId: string,
    userId: string,
    dto: CreatePredictionDto,
  ): Promise<CreatePredictionResult> {
    await this.verifyMembership(organizationId, userId);

    if (!VALID_TYPES.includes(dto.type)) {
      throw new BadRequestException(
        `Invalid prediction type. Valid types: ${VALID_TYPES.join(', ')}`,
      );
    }

    if (dto.fieldId) {
      const field = await this.prisma.field.findUnique({
        where: { id: dto.fieldId },
        include: { farm: true },
      });
      if (!field || field.farm.organizationId !== organizationId) {
        throw new BadRequestException('Invalid field for this organization.');
      }
    }

    if (dto.cropCycleId) {
      const cycle = await this.prisma.cropCycle.findUnique({
        where: { id: dto.cropCycleId },
      });
      if (!cycle || cycle.organizationId !== organizationId) {
        throw new BadRequestException('Invalid crop cycle for this organization.');
      }
    }

    if (dto.modelVersionId) {
      const modelVersion = await this.prisma.modelVersion.findUnique({
        where: { id: dto.modelVersionId },
      });
      if (!modelVersion) {
        throw new BadRequestException('Invalid model version.');
      }
    }

    const prediction = await this.prisma.aiPrediction.create({
      data: {
        organizationId,
        fieldId: dto.fieldId ?? null,
        cropCycleId: dto.cropCycleId ?? null,
        type: dto.type,
        status: 'PENDING',
        inputData: dto.inputData ?? {},
        modelVersionId: dto.modelVersionId ?? null,
        predictedAt: dto.predictedAt ? new Date(dto.predictedAt) : null,
        notes: dto.notes ?? null,
      },
    });

    return {
      id: prediction.id,
      organizationId: prediction.organizationId,
      fieldId: prediction.fieldId,
      cropCycleId: prediction.cropCycleId,
      type: prediction.type as AIPredictionType,
      status: prediction.status as AIPredictionStatus,
      inputData: prediction.inputData as Record<string, unknown>,
      modelVersionId: prediction.modelVersionId,
      predictedAt: prediction.predictedAt?.toISOString() ?? null,
      notes: prediction.notes,
      createdAt: prediction.createdAt.toISOString(),
    };
  }

  async listPredictions(
    organizationId: string,
    userId: string,
    filters: ListPredictionFilters,
  ): Promise<PredictionListResult> {
    await this.verifyMembership(organizationId, userId);

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      organizationId,
    };

    if (filters.fieldId) where.fieldId = filters.fieldId;
    if (filters.cropCycleId) where.cropCycleId = filters.cropCycleId;
    if (filters.type) where.type = filters.type;
    if (filters.status) where.status = filters.status;
    if (filters.modelVersionId) where.modelVersionId = filters.modelVersionId;

    if (filters.startDate || filters.endDate) {
      where.predictedAt = {};
      if (filters.startDate) where.predictedAt = { ...(where.predictedAt as object), gte: new Date(filters.startDate) };
      if (filters.endDate) where.predictedAt = { ...(where.predictedAt as object), lte: new Date(filters.endDate) };
    }

    const [predictions, total] = await this.prisma.$transaction(async (tx) => {
      const [predictions, total] = await Promise.all([
        tx.aiPrediction.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            field: { select: { id: true, name: true, fieldCode: true } },
            cropCycle: { select: { id: true, name: true } },
            modelVersion: { select: { id: true, name: true, version: true } },
          },
        }),
        tx.aiPrediction.count({ where }),
      ]);
      return [predictions, total];
    });

    return {
      predictions: (predictions as any[]).map((p: any) => ({
        id: p.id,
        fieldId: p.fieldId,
        cropCycleId: p.cropCycleId,
        fieldName: (p.field as { name: string | null } | null)?.name ?? null,
        fieldCode: (p.field as { fieldCode: string | null } | null)?.fieldCode ?? null,
        cropCycleName: (p.cropCycle as { name: string | null } | null)?.name ?? null,
        type: p.type as AIPredictionType,
        status: p.status as AIPredictionStatus,
        confidence: p.confidence ? Number(p.confidence) : null,
        modelVersion: p.modelVersion
          ? { id: p.modelVersion.id, name: p.modelVersion.name, version: p.modelVersion.version }
          : null,
        predictedAt: p.predictedAt?.toISOString() ?? null,
        createdAt: p.createdAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getPrediction(
    predictionId: string,
    userId: string,
  ): Promise<GetPredictionResult> {
    const prediction = await this.prisma.aiPrediction.findUnique({
      where: { id: predictionId },
      include: {
        field: true,
        cropCycle: true,
        modelVersion: true,
      },
    });

    if (!prediction) {
      throw new NotFoundException('AI prediction not found.');
    }

    await this.verifyMembership(prediction.organizationId, userId);

    return {
      id: prediction.id,
      organizationId: prediction.organizationId,
      fieldId: prediction.fieldId,
      cropCycleId: prediction.cropCycleId,
      type: prediction.type as AIPredictionType,
      status: prediction.status as AIPredictionStatus,
      inputData: prediction.inputData as Record<string, unknown>,
      result: prediction.result as Record<string, unknown> | null,
      confidence: prediction.confidence ? Number(prediction.confidence) : null,
      actualOutcome: prediction.actualOutcome as Record<string, unknown> | null,
      evaluationScore: prediction.evaluationScore
        ? Number(prediction.evaluationScore)
        : null,
      modelVersionId: prediction.modelVersionId,
      predictedAt: prediction.predictedAt?.toISOString() ?? null,
      evaluatedAt: prediction.evaluatedAt?.toISOString() ?? null,
      notes: prediction.notes,
      createdAt: prediction.createdAt.toISOString(),
      updatedAt: prediction.updatedAt.toISOString(),
    };
  }

  async updatePredictionResult(
    predictionId: string,
    userId: string,
    dto: UpdatePredictionResultDto,
  ): Promise<GetPredictionResult> {
    const prediction = await this.prisma.aiPrediction.findUnique({
      where: { id: predictionId },
    });

    if (!prediction) {
      throw new NotFoundException('AI prediction not found.');
    }

    await this.verifyMembership(prediction.organizationId, userId);

    if (prediction.status === 'COMPLETED') {
      throw new BadRequestException(
        'Cannot update a completed prediction. Create a new one instead.',
      );
    }

    if (dto.confidence < 0 || dto.confidence > 1) {
      throw new BadRequestException('Confidence must be between 0 and 1.');
    }

    const updated = await this.prisma.aiPrediction.update({
      where: { id: predictionId },
      data: {
        status: 'COMPLETED',
        result: dto.result,
        confidence: dto.confidence,
        predictedAt: new Date(),
      },
      include: {
        field: true,
        cropCycle: true,
        modelVersion: true,
      },
    });

    return this.mapToGetPredictionResult(updated);
  }

  async evaluatePrediction(
    predictionId: string,
    userId: string,
    dto: EvaluatePredictionDto,
  ): Promise<GetPredictionResult> {
    const prediction = await this.prisma.aiPrediction.findUnique({
      where: { id: predictionId },
    });

    if (!prediction) {
      throw new NotFoundException('AI prediction not found.');
    }

    await this.verifyMembership(prediction.organizationId, userId);

    if (prediction.status !== 'COMPLETED') {
      throw new BadRequestException('Can only evaluate completed predictions.');
    }

    if (dto.evaluationScore < 0 || dto.evaluationScore > 1) {
      throw new BadRequestException('Evaluation score must be between 0 and 1.');
    }

    const updated = await this.prisma.aiPrediction.update({
      where: { id: predictionId },
      data: {
        actualOutcome: dto.actualOutcome,
        evaluationScore: dto.evaluationScore,
        evaluatedAt: new Date(),
      },
      include: {
        field: true,
        cropCycle: true,
        modelVersion: true,
      },
    });

    return this.mapToGetPredictionResult(updated);
  }

  async deletePrediction(predictionId: string, userId: string): Promise<void> {
    const prediction = await this.prisma.aiPrediction.findUnique({
      where: { id: predictionId },
    });

    if (!prediction) {
      throw new NotFoundException('AI prediction not found.');
    }

    await this.verifyMembership(prediction.organizationId, userId);

    await this.prisma.aiPrediction.delete({
      where: { id: predictionId },
    });
  }

  async getStats(
    organizationId: string,
    userId: string,
  ): Promise<PredictionStats> {
    await this.verifyMembership(organizationId, userId);

    const [total, byType, byStatus, avgConfidence] =
      await this.prisma.$transaction(async (tx) => {
        const [total, byType, byStatus, avgConfidence] = await Promise.all([
          tx.aiPrediction.count({ where: { organizationId } }),
          tx.aiPrediction.groupBy({
            by: ['type'],
            where: { organizationId },
            _count: { id: true },
          }),
          tx.aiPrediction.groupBy({
            by: ['status'],
            where: { organizationId },
            _count: { id: true },
          }),
          tx.aiPrediction.aggregate({
            where: {
              organizationId,
              status: 'COMPLETED',
            },
            _avg: { confidence: true, evaluationScore: true },
          }),
        ]);
        return [total, byType, byStatus, avgConfidence];
      });

    return {
      total,
      byType: byType.reduce(
        (acc: Record<string, number>, b: any) => {
          acc[b.type] = b._count.id;
          return acc;
        },
        {} as Record<string, number>,
      ),
      byStatus: byStatus.reduce(
        (acc: Record<string, number>, b: any) => {
          acc[b.status] = b._count.id;
          return acc;
        },
        {} as Record<string, number>,
      ),
      avgConfidence: avgConfidence._avg.confidence
        ? Number(avgConfidence._avg.confidence)
        : null,
      avgEvaluationScore: avgConfidence._avg.evaluationScore
        ? Number(avgConfidence._avg.evaluationScore)
        : null,
    };
  }

  async getDecisionCenter(
    organizationId: string,
    userId: string,
  ): Promise<DecisionCenterSummary> {
    await this.verifyMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: { farm: { organizationId } },
      include: { farm: true },
    });

    const fieldMap = new Map<string, { name: string; farmId: string }>(
      (fields as Array<any>).map((f: any) => [f.id, { name: f.name, farmId: f.farmId }]),
    );

    const predictions = await this.prisma.aiPrediction.findMany({
      where: { organizationId },
      include: { modelVersion: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const insights: DecisionCenterInsight[] = [];

    for (const pred of predictions) {
      const fieldInfo = fieldMap.get(pred.fieldId ?? '');
      if (!fieldInfo) continue;

      const confidence = pred.confidence ? Number(pred.confidence) : null;
      const priority = this.determinePriority(pred, confidence);
      const actionRequired = priority === 'URGENT' || priority === 'HIGH';

      insights.push({
        id: pred.id,
        fieldId: pred.fieldId ?? '',
        fieldName: fieldInfo.name,
        type: pred.type as AIPredictionType,
        title: this.getInsightTitle(pred.type, pred.status),
        description: this.getInsightDescription(pred),
        priority,
        confidence,
        dataSource: pred.modelVersion
          ? `${pred.modelVersion.name} v${pred.modelVersion.version}`
          : 'default model',
        modelVersion: pred.modelVersionId ?? 'default',
        createdAt: pred.createdAt.toISOString(),
        actionRequired,
        recommendedAction: this.getRecommendedAction(pred.type, pred.status, confidence),
      });
    }

    insights.sort((a, b) => {
      const pMap: Record<DecisionPriority, number> = {
        URGENT: 4,
        HIGH: 3,
        MEDIUM: 2,
        LOW: 1,
      };
      return pMap[b.priority] - pMap[a.priority];
    });

    const urgentCount = insights.filter((i) => i.priority === 'URGENT').length;
    const highCount = insights.filter((i) => i.priority === 'HIGH').length;
    const mediumCount = insights.filter((i) => i.priority === 'MEDIUM').length;
    const lowCount = insights.filter((i) => i.priority === 'LOW').length;

    const dataSources = new Set<string>();
    const modelVersions = new Set<string>();
    for (const ins of insights) {
      dataSources.add(ins.dataSource);
      modelVersions.add(ins.modelVersion);
    }

    return {
      organizationId,
      generatedAt: new Date().toISOString(),
      totalInsights: insights.length,
      urgentCount,
      highCount,
      mediumCount,
      lowCount,
      insights,
      dataSources: Array.from(dataSources),
      modelVersions: Array.from(modelVersions),
    };
  }

  async getFieldDecisions(
    fieldId: string,
    userId: string,
  ): Promise<{
    fieldId: string;
    fieldName: string;
    insights: DecisionCenterInsight[];
    summary: { total: number; urgent: number; high: number; medium: number; low: number };
  }> {
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: { farm: true },
    });
    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.verifyMembership(field.farm.organizationId, userId);

    const center = await this.getDecisionCenter(field.farm.organizationId, userId);
    const fieldInsights = center.insights.filter((i) => i.fieldId === fieldId);

    const summary = {
      total: fieldInsights.length,
      urgent: fieldInsights.filter((i) => i.priority === 'URGENT').length,
      high: fieldInsights.filter((i) => i.priority === 'HIGH').length,
      medium: fieldInsights.filter((i) => i.priority === 'MEDIUM').length,
      low: fieldInsights.filter((i) => i.priority === 'LOW').length,
    };

    return {
      fieldId,
      fieldName: field.name,
      insights: fieldInsights,
      summary,
    };
  }

  async getAIDecisionOverview(
    organizationId: string,
    userId: string,
  ): Promise<{
    organizationId: string;
    assessedAt: string;
    totalPredictions: number;
    pendingCount: number;
    completedCount: number;
    errorCount: number;
    avgConfidence: number | null;
    topTypes: Array<{ type: string; count: number }>;
    urgentInsights: Array<DecisionCenterInsight>;
  }> {
    await this.verifyMembership(organizationId, userId);

    const [total, pendingCount, completedCount, errorCount, avgConfidence, byType] =
      await this.prisma.$transaction(async (tx) => {
        const [total, pendingCount, completedCount, errorCount, avgConfidence, byType] =
          await Promise.all([
            tx.aiPrediction.count({ where: { organizationId } }),
            tx.aiPrediction.count({ where: { organizationId, status: 'PENDING' } }),
            tx.aiPrediction.count({ where: { organizationId, status: 'COMPLETED' } }),
            tx.aiPrediction.count({ where: { organizationId, status: 'ERROR' } }),
            tx.aiPrediction.aggregate({
              where: {
                organizationId,
                status: 'COMPLETED',
              },
              _avg: { confidence: true },
            }),
            tx.aiPrediction.groupBy({
              by: ['type'],
              where: { organizationId },
              _count: { id: true },
              orderBy: { _count: { id: 'desc' } },
              take: 5,
            }),
          ]);
        return [total, pendingCount, completedCount, errorCount, avgConfidence, byType];
      });

    const center = await this.getDecisionCenter(organizationId, userId);
    const urgentInsights = center.insights.filter((i) => i.priority === 'URGENT').slice(0, 5);

    return {
      organizationId,
      assessedAt: new Date().toISOString(),
      totalPredictions: total,
      pendingCount,
      completedCount,
      errorCount,
      avgConfidence: avgConfidence._avg.confidence
        ? Number(avgConfidence._avg.confidence)
        : null,
      topTypes: byType.map((b: any) => ({ type: b.type, count: b._count.id })),
      urgentInsights,
    };
  }

  private mapToGetPredictionResult(prediction: any): GetPredictionResult {
    return {
      id: prediction.id,
      organizationId: prediction.organizationId,
      fieldId: prediction.fieldId,
      cropCycleId: prediction.cropCycleId,
      type: prediction.type as AIPredictionType,
      status: prediction.status as AIPredictionStatus,
      inputData: prediction.inputData as Record<string, unknown>,
      result: prediction.result as Record<string, unknown> | null,
      confidence: prediction.confidence ? Number(prediction.confidence) : null,
      actualOutcome: prediction.actualOutcome as Record<string, unknown> | null,
      evaluationScore: prediction.evaluationScore
        ? Number(prediction.evaluationScore)
        : null,
      modelVersionId: prediction.modelVersionId,
      predictedAt: prediction.predictedAt?.toISOString() ?? null,
      evaluatedAt: prediction.evaluatedAt?.toISOString() ?? null,
      notes: prediction.notes,
      createdAt: prediction.createdAt.toISOString(),
      updatedAt: prediction.updatedAt.toISOString(),
    };
  }

  private determinePriority(pred: any, confidence: number | null): DecisionPriority {
    if (pred.status === 'ERROR') return 'URGENT';
    if (pred.status === 'PENDING' && !confidence) return 'MEDIUM';
    if (confidence !== null && confidence < 0.4) return 'HIGH';
    if (confidence !== null && confidence < 0.6) return 'MEDIUM';
    if (pred.status === 'COMPLETED' && confidence !== null && confidence >= 0.75) return 'LOW';
    return 'LOW';
  }

  private getInsightTitle(type: string, status: string): string {
    const titles: Record<string, string> = {
      YIELD_FORECAST: 'Yield Forecast',
      DISEASE_RISK: 'Disease Risk Assessment',
      WATER_REQUIREMENT: 'Irrigation Recommendation',
      PRICE_FORECAST: 'Price Forecast',
      NDVI_ANOMALY: 'NDVI Anomaly Detection',
      HARVEST_ESTIMATE: 'Harvest Estimate',
      IRRIGATION_RECOMMENDATION: 'Irrigation Recommendation',
      FERTILIZER_RECOMMENDATION: 'Fertilizer Recommendation',
    };
    const base = titles[type] || 'AI Insight';
    return `${base} (${status})`;
  }

  private getInsightDescription(pred: any): string {
    const parts: string[] = [];
    if (pred.result && typeof pred.result === 'object' && Object.keys(pred.result).length > 0) {
      parts.push('Prediction result available.');
    }
    if (pred.confidence !== null) {
      parts.push(`Confidence: ${(Number(pred.confidence) * 100).toFixed(1)}%.`);
    }
    if (pred.inputData && typeof pred.inputData === 'object') {
      parts.push(`Based on ${Object.keys(pred.inputData).length} input parameter(s).`);
    }
    return parts.join(' ') || 'No detailed description available.';
  }

  private getRecommendedAction(
    type: string,
    status: string,
    confidence: number | null,
  ): string {
    if (status === 'ERROR') {
      return 'Review prediction inputs and retry processing.';
    }
    if (status === 'PENDING') {
      return 'Wait for prediction processing to complete.';
    }
    if (confidence !== null && confidence < 0.5) {
      return 'Low confidence; validate with field observations before acting.';
    }
    const actions: Record<string, string> = {
      YIELD_FORECAST: 'Use yield estimate for harvest planning and market decisions.',
      DISEASE_RISK: 'Inspect field for disease symptoms; consider preventive measures.',
      WATER_REQUIREMENT: 'Review irrigation schedule based on water requirement estimate.',
      PRICE_FORECAST: 'Consider price forecast in sales and marketing decisions.',
      NDVI_ANOMALY: 'Investigate NDVI anomaly; check for vegetation stress causes.',
      HARVEST_ESTIMATE: 'Use harvest estimate for logistics and storage planning.',
      IRRIGATION_RECOMMENDATION: 'Adjust irrigation based on water requirement recommendation.',
      FERTILIZER_RECOMMENDATION: 'Review fertilization plan based on recommendation.',
    };
    return actions[type] || 'Review AI insight and validate with field observations.';
  }
}
