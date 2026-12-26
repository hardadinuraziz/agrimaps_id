import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExplainableAIService } from './explainable-ai.service.js';

describe('ExplainableAIService', () => {
  let service: ExplainableAIService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      aiPrediction: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
      },
      field: { findUnique: vi.fn() },
    };    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new ExplainableAIService(prisma, access as never);
  });

  describe('explainPrediction', () => {
    it('returns explanation for a completed prediction', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        type: 'YIELD_FORECAST',
        status: 'COMPLETED',
        confidence: 0.85,
        result: { predictedYield: 5000 },
        inputData: { fieldId: 'field_1', cropVarietyId: 'variety_1' },
        organizationId: 'org_1',
        fieldId: 'field_1',
        modelVersionId: 'mv_1',
        predictedAt: new Date('2024-01-15'),
        createdAt: new Date('2024-01-10'),
        modelVersion: { name: 'YieldModel', version: '1.0' },
      });

      const result = await service.explainPrediction('pred_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.predictionId).toBe('pred_1');
      expect(result.predictionType).toBe('YIELD_FORECAST');
      expect(result.confidence).toBe(0.85);
      expect(result.result).toEqual({ predictedYield: 5000 });
      expect(result.explanation).toContain('Prediction type: YIELD_FORECAST');
      expect(result.recommendation).toContain('High-confidence');
      expect(result.dataSource.length).toBeGreaterThan(0);
    });

    it('throws NotFoundException when prediction does not exist', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue(null);

      await expect(service.explainPrediction('pred_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('handles prediction with no confidence score', async () => {
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        type: 'YIELD_FORECAST',
        status: 'COMPLETED',
        confidence: null,
        result: {},
        inputData: {},
        organizationId: 'org_1',
        fieldId: 'field_1',
        modelVersionId: null,
        predictedAt: new Date('2024-01-15'),
        createdAt: new Date('2024-01-10'),
        modelVersion: null,
      });

      const result = await service.explainPrediction('pred_1', 'user_1');

      expect(result.confidence).toBeNull();
      expect(result.limitations.some((l) => l.includes('Confidence'))).toBe(true);
      expect(result.recommendation).toContain('Confidence not available');
    });
  });

  describe('getAIInsightSummary', () => {
    it('returns insight summary for a field', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.aiPrediction.findMany.mockResolvedValue([
        {
          id: 'pred_1',
          type: 'YIELD_FORECAST',
          status: 'COMPLETED',
          confidence: 0.85,
          result: { predictedYield: 5000 },
          inputData: { fieldId: 'field_1' },
          modelVersionId: 'mv_1',
          predictedAt: new Date('2024-01-15'),
          createdAt: new Date('2024-01-10'),
          modelVersion: { name: 'YieldModel', version: '1.0' },
        },
      ]);
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        type: 'YIELD_FORECAST',
        status: 'COMPLETED',
        confidence: 0.85,
        result: { predictedYield: 5000 },
        inputData: { fieldId: 'field_1' },
        organizationId: 'org_1',
        fieldId: 'field_1',
        modelVersionId: 'mv_1',
        predictedAt: new Date('2024-01-15'),
        createdAt: new Date('2024-01-10'),
        modelVersion: { name: 'YieldModel', version: '1.0' },
      });
      prisma.aiPrediction.count.mockResolvedValue(0);

      const result = await service.getAIInsightSummary('field_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.fieldId).toBe('field_1');
      expect(result.fieldName).toBe('North Field');
      expect(result.predictions.length).toBe(1);
      expect(result.overallAssessment).toContain('completed prediction');
      expect(result.priorityActions.length).toBeGreaterThan(0);
    });

    it('throws NotFoundException when field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(service.getAIInsightSummary('field_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('listExplainedPredictions', () => {
    it('returns explained predictions for an organization', async () => {
      prisma.aiPrediction.findMany.mockResolvedValue([
        {
          id: 'pred_1',
          type: 'YIELD_FORECAST',
          status: 'COMPLETED',
          confidence: 0.85,
          result: { predictedYield: 5000 },
          inputData: {},
          modelVersionId: 'mv_1',
          predictedAt: new Date('2024-01-15'),
          createdAt: new Date('2024-01-10'),
          organizationId: 'org_1',
          fieldId: 'field_1',
          modelVersion: { name: 'YieldModel', version: '1.0' },
          field: { id: 'field_1', name: 'North Field', farm: { id: 'farm_1' } },
        },
      ]);
      prisma.aiPrediction.findUnique.mockResolvedValue({
        id: 'pred_1',
        type: 'YIELD_FORECAST',
        status: 'COMPLETED',
        confidence: 0.85,
        result: { predictedYield: 5000 },
        inputData: {},
        organizationId: 'org_1',
        fieldId: 'field_1',
        modelVersionId: 'mv_1',
        predictedAt: new Date('2024-01-15'),
        createdAt: new Date('2024-01-10'),
        modelVersion: { name: 'YieldModel', version: '1.0' },
      });

      const result = await service.listExplainedPredictions('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.length).toBe(1);
    });
  });
});
