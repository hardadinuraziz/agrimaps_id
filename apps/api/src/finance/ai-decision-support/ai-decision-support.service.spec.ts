import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AIDecisionSupportService } from './ai-decision-support.service.js';

const ORG_ID = 'org_1';
const USER_ID = 'user_1';

function makeMockPrisma(overrides: Record<string, any> = {}): any {
  const base = {
    field: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    farm: {
      findUnique: vi.fn(),
    },
    cropCycle: {
      findUnique: vi.fn(),
    },
    modelVersion: {
      findUnique: vi.fn(),
    },
    aiPrediction: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      groupBy: vi.fn(),
      aggregate: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  return { ...base, ...overrides } as any;
}

function makeMockOrgAccess(): any {
  return {
    requireMembership: vi.fn().mockResolvedValue(undefined),
  } as any;
}

describe('AIDecisionSupportService', () => {
  let prisma: any;
  let orgAccess: any;
  let service: AIDecisionSupportService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    service = new AIDecisionSupportService(prisma, orgAccess);
  });

  describe('createPrediction', () => {
    it('should throw when organization membership is denied', async () => {
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));

      await expect(
        service.createPrediction(ORG_ID, USER_ID, {
          type: 'YIELD_FORECAST',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw for invalid prediction type', async () => {
      await expect(
        service.createPrediction(ORG_ID, USER_ID, {
          type: 'INVALID_TYPE' as any,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create a prediction successfully', async () => {
      prisma.aiPrediction.create.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        fieldId: null,
        cropCycleId: null,
        type: 'YIELD_FORECAST',
        status: 'PENDING',
        inputData: {},
        modelVersionId: null,
        predictedAt: null,
        notes: null,
        createdAt: new Date(),
      });

      const result = await service.createPrediction(ORG_ID, USER_ID, {
        type: 'YIELD_FORECAST',
        inputData: { cropType: 'corn' },
      });

      expect(result.id).toBe('pred_1');
      expect(result.type).toBe('YIELD_FORECAST');
      expect(result.status).toBe('PENDING');
      expect(orgAccess.requireMembership).toHaveBeenCalledWith(ORG_ID, USER_ID);
    });

    it('should validate field belongs to organization', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        farm: { organizationId: 'other_org' },
      });

      await expect(
        service.createPrediction(ORG_ID, USER_ID, {
          type: 'YIELD_FORECAST',
          fieldId: 'field_1',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('listPredictions', () => {
    it('should throw when organization membership is denied', async () => {
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));

      await expect(
        service.listPredictions(ORG_ID, USER_ID, {}),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return empty prediction list', async () => {
      prisma.aiPrediction.findMany.mockResolvedValue([]);
      prisma.aiPrediction.count.mockResolvedValue(0);
      prisma.$transaction.mockResolvedValueOnce([[], 0]);

      const result = await service.listPredictions(ORG_ID, USER_ID, {});

      expect(result.predictions).toEqual([]);
      expect(result.pagination.total).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });

    it('should return predictions with pagination', async () => {
      const now = new Date();
      prisma.aiPrediction.findMany.mockResolvedValue([
        {
          id: 'pred_1',
          fieldId: null,
          cropCycleId: null,
          type: 'YIELD_FORECAST',
          status: 'COMPLETED',
          inputData: {},
          result: { yield: 5000 },
          confidence: 0.85,
          actualOutcome: null,
          evaluationScore: null,
          modelVersionId: null,
          predictedAt: now,
          createdAt: now,
          updatedAt: now,
          field: null,
          cropCycle: null,
          modelVersion: null,
        },
      ]);
      prisma.aiPrediction.count.mockResolvedValue(1);
      prisma.$transaction.mockResolvedValueOnce([
        [
          {
            id: 'pred_1',
            fieldId: null,
            cropCycleId: null,
            type: 'YIELD_FORECAST',
            status: 'COMPLETED',
            inputData: {},
            result: { yield: 5000 },
            confidence: 0.85,
            actualOutcome: null,
            evaluationScore: null,
            modelVersionId: null,
            predictedAt: now,
            createdAt: now,
            updatedAt: now,
            field: null,
            cropCycle: null,
            modelVersion: null,
          },
        ],
        1,
      ]);

      const result = await service.listPredictions(ORG_ID, USER_ID, { page: 1, limit: 10 });

      expect(result.predictions.length).toBe(1);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
      expect(result.pagination.total).toBe(1);
      expect(result.pagination.totalPages).toBe(1);
    });
  });

  describe('getPrediction', () => {
    it('should throw NotFoundException for unknown prediction', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue(null);

      await expect(
        service.getPrediction('nonexistent', USER_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw when organization membership is denied', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
      });
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));

      await expect(
        service.getPrediction('pred_1', USER_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return prediction details', async () => {
      const now = new Date();
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        fieldId: null,
        cropCycleId: null,
        type: 'YIELD_FORECAST',
        status: 'COMPLETED',
        inputData: {},
        result: { yield: 5000 },
        confidence: 0.85,
        actualOutcome: null,
        evaluationScore: null,
        modelVersionId: null,
        predictedAt: now,
        evaluatedAt: null,
        notes: null,
        createdAt: now,
        updatedAt: now,
        field: null,
        cropCycle: null,
        modelVersion: null,
      });

      const result = await service.getPrediction('pred_1', USER_ID);

      expect(result.id).toBe('pred_1');
      expect(result.type).toBe('YIELD_FORECAST');
      expect(result.confidence).toBe(0.85);
    });
  });

  describe('updatePredictionResult', () => {
    it('should throw for unknown prediction', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue(null);

      await expect(
        service.updatePredictionResult('nonexistent', USER_ID, {
          result: { yield: 5000 },
          confidence: 0.85,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw for completed prediction', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        status: 'COMPLETED',
      });

      await expect(
        service.updatePredictionResult('pred_1', USER_ID, {
          result: { yield: 5000 },
          confidence: 0.85,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for invalid confidence', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        status: 'PENDING',
      });

      await expect(
        service.updatePredictionResult('pred_1', USER_ID, {
          result: { yield: 5000 },
          confidence: 1.5,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should update prediction result successfully', async () => {
      const now = new Date();
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        status: 'PENDING',
        fieldId: null,
        cropCycleId: null,
        type: 'YIELD_FORECAST',
        inputData: {},
        modelVersionId: null,
        predictedAt: null,
        notes: null,
      });
      prisma.aiPrediction.update.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        fieldId: null,
        cropCycleId: null,
        type: 'YIELD_FORECAST',
        status: 'COMPLETED',
        inputData: {},
        result: { yield: 5000 },
        confidence: 0.85,
        actualOutcome: null,
        evaluationScore: null,
        modelVersionId: null,
        predictedAt: now,
        evaluatedAt: null,
        notes: null,
        createdAt: now,
        updatedAt: now,
        field: null,
        cropCycle: null,
        modelVersion: null,
      });

      const result = await service.updatePredictionResult('pred_1', USER_ID, {
        result: { yield: 5000 },
        confidence: 0.85,
      });

      expect(result.status).toBe('COMPLETED');
      expect(result.confidence).toBe(0.85);
    });
  });

  describe('evaluatePrediction', () => {
    it('should throw for unknown prediction', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue(null);

      await expect(
        service.evaluatePrediction('nonexistent', USER_ID, {
          actualOutcome: { yield: 4800 },
          evaluationScore: 0.9,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw for non-completed prediction', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        status: 'PENDING',
      });

      await expect(
        service.evaluatePrediction('pred_1', USER_ID, {
          actualOutcome: { yield: 4800 },
          evaluationScore: 0.9,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should evaluate prediction successfully', async () => {
      const now = new Date();
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        status: 'COMPLETED',
        fieldId: null,
        cropCycleId: null,
        type: 'YIELD_FORECAST',
        inputData: {},
        result: { yield: 5000 },
        confidence: 0.85,
        modelVersionId: null,
        predictedAt: now,
        notes: null,
      });
      prisma.aiPrediction.update.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
        fieldId: null,
        cropCycleId: null,
        type: 'YIELD_FORECAST',
        status: 'COMPLETED',
        inputData: {},
        result: { yield: 5000 },
        confidence: 0.85,
        actualOutcome: { yield: 4800 },
        evaluationScore: 0.9,
        modelVersionId: null,
        predictedAt: now,
        evaluatedAt: now,
        notes: null,
        createdAt: now,
        updatedAt: now,
        field: null,
        cropCycle: null,
        modelVersion: null,
      });

      const result = await service.evaluatePrediction('pred_1', USER_ID, {
        actualOutcome: { yield: 4800 },
        evaluationScore: 0.9,
      });

      expect(result.evaluationScore).toBe(0.9);
      expect(result.actualOutcome).toEqual({ yield: 4800 });
    });
  });

  describe('deletePrediction', () => {
    it('should throw for unknown prediction', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue(null);

      await expect(
        service.deletePrediction('nonexistent', USER_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should delete prediction successfully', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        organizationId: ORG_ID,
      });
      prisma.aiPrediction.delete.mockResolvedValue({ id: 'pred_1' });

      await service.deletePrediction('pred_1', USER_ID);

      expect(prisma.aiPrediction.delete).toHaveBeenCalledWith({ where: { id: 'pred_1' } });
    });
  });

  describe('getStats', () => {
    it('should throw when organization membership is denied', async () => {
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));

      await expect(
        service.getStats(ORG_ID, USER_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return prediction stats', async () => {
      prisma.$transaction.mockResolvedValueOnce([
        10,
        [
          { type: 'YIELD_FORECAST', _count: { id: 5 } },
          { type: 'DISEASE_RISK', _count: { id: 3 } },
        ],
        [
          { status: 'PENDING', _count: { id: 2 } },
          { status: 'COMPLETED', _count: { id: 7 } },
          { status: 'ERROR', _count: { id: 1 } },
        ],
        { _avg: { confidence: 0.75, evaluationScore: 0.8 } },
      ]);

      const result = await service.getStats(ORG_ID, USER_ID);

      expect(result.total).toBe(10);
      expect(result.byType['YIELD_FORECAST']).toBe(5);
      expect(result.byType['DISEASE_RISK']).toBe(3);
      expect(result.byStatus['PENDING']).toBe(2);
      expect(result.byStatus['COMPLETED']).toBe(7);
      expect(result.byStatus['ERROR']).toBe(1);
      expect(result.avgConfidence).toBe(0.75);
      expect(result.avgEvaluationScore).toBe(0.8);
    });
  });

  describe('getDecisionCenter', () => {
    it('should throw when organization membership is denied', async () => {
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));

      await expect(
        service.getDecisionCenter(ORG_ID, USER_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return empty decision center', async () => {
      prisma.field.findMany.mockResolvedValue([]);
      prisma.aiPrediction.findMany.mockResolvedValue([]);

      const result = await service.getDecisionCenter(ORG_ID, USER_ID);

      expect(result.totalInsights).toBe(0);
      expect(result.urgentCount).toBe(0);
      expect(result.highCount).toBe(0);
      expect(result.mediumCount).toBe(0);
      expect(result.lowCount).toBe(0);
      expect(result.insights).toEqual([]);
    });

    it('should return decision center insights', async () => {
      const now = new Date();
      prisma.field.findMany.mockResolvedValue([
        {
          id: 'field_1',
          name: 'North Field',
          farmId: 'farm_1',
          farm: { organizationId: ORG_ID },
        },
      ]);
      prisma.aiPrediction.findMany.mockResolvedValue([
        {
          id: 'pred_1',
          fieldId: 'field_1',
          type: 'DISEASE_RISK',
          status: 'COMPLETED',
          confidence: 0.9,
          inputData: { ndvi: 0.3 },
          result: { risk: 'high' },
          modelVersionId: null,
          createdAt: now,
          updatedAt: now,
          modelVersion: null,
        },
      ]);

      const result = await service.getDecisionCenter(ORG_ID, USER_ID);

      expect(result.totalInsights).toBe(1);
      expect(result.insights[0].fieldName).toBe('North Field');
      expect(result.insights[0].type).toBe('DISEASE_RISK');
      expect(result.insights[0].priority).toBeDefined();
    });
  });

  describe('getFieldDecisions', () => {
    it('should throw NotFoundException for unknown field', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(
        service.getFieldDecisions('nonexistent', USER_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return field decisions', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: ORG_ID },
      });
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'North Field', farmId: 'farm_1', farm: { organizationId: ORG_ID } },
      ]);
      prisma.aiPrediction.findMany.mockResolvedValue([]);

      const result = await service.getFieldDecisions('field_1', USER_ID);

      expect(result.fieldId).toBe('field_1');
      expect(result.fieldName).toBe('North Field');
      expect(result.insights).toEqual([]);
    });
  });

  describe('getAIDecisionOverview', () => {
    it('should throw when organization membership is denied', async () => {
      orgAccess.requireMembership.mockRejectedValue(new NotFoundException('Not a member'));

      await expect(
        service.getAIDecisionOverview(ORG_ID, USER_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return AI decision overview', async () => {
      prisma.$transaction.mockResolvedValueOnce([
        10, 2, 7, 1,
        { _avg: { confidence: 0.75 } },
        [
          { type: 'YIELD_FORECAST', _count: { id: 5 } },
          { type: 'DISEASE_RISK', _count: { id: 3 } },
        ],
      ]);

      vi.spyOn(service, 'getDecisionCenter').mockResolvedValue({
        organizationId: ORG_ID,
        generatedAt: new Date().toISOString(),
        totalInsights: 0,
        urgentCount: 0,
        highCount: 0,
        mediumCount: 0,
        lowCount: 0,
        insights: [],
        dataSources: [],
        modelVersions: [],
      } as any);

      const result = await service.getAIDecisionOverview(ORG_ID, USER_ID);

      expect(result.totalPredictions).toBe(10);
      expect(result.pendingCount).toBe(2);
      expect(result.completedCount).toBe(7);
      expect(result.errorCount).toBe(1);
      expect(result.avgConfidence).toBe(0.75);
      expect(result.topTypes.length).toBe(2);
      expect(result.urgentInsights).toEqual([]);
    });
  });
});
