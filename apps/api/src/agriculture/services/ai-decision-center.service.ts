import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export type DecisionPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface DecisionCenterInsight {
  id: string;
  fieldId: string;
  fieldName: string;
  type: string;
  title: string;
  description: string;
  priority: DecisionPriority;
  confidence: number | null;
  dataSource: string;
  modelVersion: string;
  createdAt: Date;
  actionRequired: boolean;
  recommendedAction: string;
}

export interface DecisionCenterSummary {
  organizationId: string;
  generatedAt: Date;
  totalInsights: number;
  urgentCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  insights: DecisionCenterInsight[];
  dataSources: string[];
  modelVersions: string[];
}

@Injectable()
export class AIDecisionCenterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async getDecisionCenter(
    organizationId: string,
    userId: string,
  ): Promise<DecisionCenterSummary> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const fields = await this.prisma.field.findMany({
      where: { farm: { organizationId } },
      include: { farm: true },
    });

    const fieldMap = new Map<string, { name: string; farmId: string }>(
      fields.map((f: any) => [f.id, { name: f.name, farmId: f.farmId }]),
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
        type: pred.type,
        title: this.getInsightTitle(pred.type, pred.status),
        description: this.getInsightDescription(pred),
        priority,
        confidence,
        dataSource: pred.modelVersion
          ? `${pred.modelVersion.name} v${pred.modelVersion.version}`
          : 'default model',
        modelVersion: pred.modelVersionId ?? 'default',
        createdAt: pred.createdAt,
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
      generatedAt: new Date(),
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

    await this.organizationAccess.requireMembership(
      field.farm.organizationId,
      userId,
    );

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
