import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateaiPredictionDto {
  organizationId: string;
  fieldId?: string;
  cropCycleId?: string;
  type: string;
  inputData?: any;
  modelVersionId?: string;
  predictedAt?: string | Date;
  notes?: string;
}

export interface EvaluateaiPredictionDto {
  actualOutcome: any;
  evaluationScore: number;
}

export interface aiPredictionFilters {
  organizationId: string;
  fieldId?: string;
  cropCycleId?: string;
  type?: string;
  status?: string;
  modelVersionId?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  page?: number;
  limit?: number;
}

const VALID_TYPES = [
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
export class AIPredictionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreateaiPredictionDto, userId: string) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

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
      if (!field || field.farm.organizationId !== dto.organizationId) {
        throw new BadRequestException('Invalid field for this organization.');
      }
    }

    if (dto.cropCycleId) {
      const cycle = await this.prisma.cropCycle.findUnique({
        where: { id: dto.cropCycleId },
      });
      if (!cycle || cycle.organizationId !== dto.organizationId) {
        throw new BadRequestException(
          'Invalid crop cycle for this organization.',
        );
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

    return this.prisma.aiPrediction.create({
      data: {
        organizationId: dto.organizationId,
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
  }

  async list(filters: aiPredictionFilters, userId: string) {
    await this.organizationAccess.requireMembership(
      filters.organizationId,
      userId,
    );

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId: filters.organizationId,
    };

    if (filters.fieldId) where.fieldId = filters.fieldId;
    if (filters.cropCycleId) where.cropCycleId = filters.cropCycleId;
    if (filters.type) where.type = filters.type;
    if (filters.status) where.status = filters.status;
    if (filters.modelVersionId) where.modelVersionId = filters.modelVersionId;

    if (filters.startDate || filters.endDate) {
      where.predictedAt = {};
      if (filters.startDate) where.predictedAt.gte = new Date(filters.startDate);
      if (filters.endDate) where.predictedAt.lte = new Date(filters.endDate);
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
      predictions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOne(predictionId: string, userId: string) {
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

    await this.organizationAccess.requireMembership(
      prediction.organizationId,
      userId,
    );

    return prediction;
  }

  async updateResult(predictionId: string, result: any, confidence: number, userId: string) {
    const prediction = await this.prisma.aiPrediction.findUnique({
      where: { id: predictionId },
    });

    if (!prediction) {
      throw new NotFoundException('AI prediction not found.');
    }

    await this.organizationAccess.requireMembership(
      prediction.organizationId,
      userId,
    );

    if (prediction.status === 'COMPLETED') {
      throw new BadRequestException(
        'Cannot update a completed prediction. Create a new one instead.',
      );
    }

    return this.prisma.aiPrediction.update({
      where: { id: predictionId },
      data: {
        status: 'COMPLETED',
        result,
        confidence,
        predictedAt: new Date(),
      },
    });
  }

  async evaluate(predictionId: string, dto: EvaluateaiPredictionDto, userId: string) {
    const prediction = await this.prisma.aiPrediction.findUnique({
      where: { id: predictionId },
    });

    if (!prediction) {
      throw new NotFoundException('AI prediction not found.');
    }

    await this.organizationAccess.requireMembership(
      prediction.organizationId,
      userId,
    );

    if (prediction.status !== 'COMPLETED') {
      throw new BadRequestException(
        'Can only evaluate completed predictions.',
      );
    }

    if (dto.evaluationScore < 0 || dto.evaluationScore > 1) {
      throw new BadRequestException(
        'Evaluation score must be between 0 and 1.',
      );
    }

    return this.prisma.aiPrediction.update({
      where: { id: predictionId },
      data: {
        actualOutcome: dto.actualOutcome,
        evaluationScore: dto.evaluationScore,
        evaluatedAt: new Date(),
      },
    });
  }

  async deletePrediction(predictionId: string, userId: string) {
    const prediction = await this.prisma.aiPrediction.findUnique({
      where: { id: predictionId },
    });

    if (!prediction) {
      throw new NotFoundException('AI prediction not found.');
    }

    await this.organizationAccess.requireMembership(
      prediction.organizationId,
      userId,
    );

    return this.prisma.aiPrediction.delete({
      where: { id: predictionId },
    });
  }

  async getStats(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const [total, byType, byStatus, avgConfidence] = await this.prisma.$transaction(async (tx) => {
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
}
